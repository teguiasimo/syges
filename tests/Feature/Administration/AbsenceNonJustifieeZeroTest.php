<?php

/** @var TestCase $this */

use App\Models\AnneeScolaire;
use App\Models\Attribution;
use App\Models\Classe;
use App\Models\Cycle;
use App\Models\DispenseEleve;
use App\Models\Eleve;
use App\Models\Etablissement;
use App\Models\Evaluation;
use App\Models\GroupeMatiere;
use App\Models\Inscription;
use App\Models\Institution;
use App\Models\Matiere;
use App\Models\MatiereNiveau;
use App\Models\Niveau;
use App\Models\Note;
use App\Models\Periode;
use App\Models\Personnel;
use App\Models\Section;
use App\Models\User;
use App\Services\BulletinCalculationService;
use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdfWrapper;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

use function Pest\Laravel\actingAs;

/**
 * Tests de fonctionnalités pour le paramétrage par établissement des absences non justifiées aux évaluations.
 *
 * Vérifie de bout en bout :
 * - La persistance de l'option `absence_non_justifiee_zero` (true par défaut, désactivable/réactivable).
 * - Le calcul trimestriel, séquentiel et annuel lorsque l'option est désactivée (neutralisation) vs activée (0/20).
 * - Le maintien de la neutralisation pour les absences justifiées (`absent_justifie`), `non_evalue` et dispenses officielles.
 * - L'absence de fausse note éliminatoire lorsqu'aucun seuil n'est configuré sur la matière.
 * - Le rendu explicite `Abs.NJ (0)` / `ANJ (0)` / `ABS (0)` sur les bulletins, relevés et état de remplissage.
 * - La transmission du drapeau `absence_non_justifiee_zero` par `NoteController::getGrille`.
 */
beforeEach(function () {
    /** @var TestCase $this */
    $this->withoutVite();

    Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);

    $this->adminUser = User::factory()->create();
    $this->adminUser->assignRole('super-admin');

    $this->institution = Institution::create([
        'code' => 'INST-ANJ',
        'nom' => 'Institution Test ANJ',
        'ville' => 'Yaoundé',
    ]);

    $this->etablissement = Etablissement::create([
        'institution_id' => $this->institution->id,
        'code' => 'CES-ANJ',
        'nom' => 'Collège Test ANJ',
        'statut_juridique' => 'Public',
        'ordre_enseignement' => 'Secondaire_General',
        'seuil_classement_actif' => true,
        'mode_seuil_classement' => 'pourcentage',
        'seuil_classement_valeur' => 60.00,
    ]);

    $this->annee = AnneeScolaire::create([
        'nom' => 'Année Scolaire 2026-2027',
        'code' => '2026-2027',
        'date_debut' => '2026-09-01',
        'date_fin' => '2027-06-30',
        'is_current' => true,
    ]);

    $this->section = Section::create([
        'etablissement_id' => $this->etablissement->id,
        'nom' => 'Francophone',
        'code' => 'FR',
    ]);

    $this->cycle = Cycle::create([
        'section_id' => $this->section->id,
        'nom' => 'Premier Cycle',
        'code' => 'C1',
        'ordre' => 1,
    ]);

    $this->niveau = Niveau::create([
        'cycle_id' => $this->cycle->id,
        'nom' => 'Troisième',
        'code' => '3E',
        'ordre' => 4,
    ]);

    $this->classe = Classe::create([
        'etablissement_id' => $this->etablissement->id,
        'niveau_id' => $this->niveau->id,
        'nom' => '3e ALL',
        'code' => '3ALL',
        'serie' => 'Toutes',
    ]);

    $this->periode = Periode::create([
        'etablissement_id' => $this->etablissement->id,
        'annee_scolaire_id' => $this->annee->id,
        'nom' => 'Premier Trimestre',
        'code' => 'T1',
        'ordre' => 1,
        'date_debut' => '2026-09-01',
        'date_fin' => '2026-11-30',
    ]);

    $this->eval1 = Evaluation::create([
        'periode_id' => $this->periode->id,
        'nom' => 'Évaluation 1',
        'code' => 'EV1',
        'ordre' => 1,
        'ponderation' => 1.0,
        'date_evaluation' => '2026-10-10',
    ]);

    $this->eval2 = Evaluation::create([
        'periode_id' => $this->periode->id,
        'nom' => 'Évaluation 2',
        'code' => 'EV2',
        'ordre' => 2,
        'ponderation' => 1.0,
        'date_evaluation' => '2026-11-15',
    ]);

    $this->groupe = GroupeMatiere::create([
        'etablissement_id' => $this->etablissement->id,
        'code' => 'SCI',
        'nom' => 'Sciences',
        'ordre' => 1,
    ]);

    $this->personnel = Personnel::create([
        'etablissement_id' => $this->etablissement->id,
        'user_id' => $this->adminUser->id,
        'matricule' => 'PROF-ANJ-01',
        'nom' => 'NKOA',
        'prenom' => 'PAUL',
        'sexe' => 'M',
        'telephone' => '670000001',
        'fonction_principale' => 'Enseignant',
        'type_contrat' => 'permanent',
        'date_embauche' => '2020-09-01',
        'statut' => 'actif',
        'is_enseignant' => true,
    ]);

    // Maths (coef 4) et Physique (coef 2) sans seuil éliminatoire, plus EPS (coef 2) pour tester la dispense
    $this->matMaths = Matiere::create([
        'institution_id' => $this->institution->id,
        'nom' => 'Mathématiques',
        'code' => 'MATH',
        'coefficient_defaut' => 4,
    ]);
    MatiereNiveau::create([
        'niveau_id' => $this->niveau->id,
        'matiere_id' => $this->matMaths->id,
        'groupe_matiere_id' => $this->groupe->id,
        'serie' => 'Toutes',
        'coefficient' => 4,
        'note_eliminatoire' => null,
        'is_comptabilisee' => true,
    ]);

    $this->matPhysique = Matiere::create([
        'institution_id' => $this->institution->id,
        'nom' => 'Physique',
        'code' => 'PHYS',
        'coefficient_defaut' => 2,
    ]);
    MatiereNiveau::create([
        'niveau_id' => $this->niveau->id,
        'matiere_id' => $this->matPhysique->id,
        'groupe_matiere_id' => $this->groupe->id,
        'serie' => 'Toutes',
        'coefficient' => 2,
        'note_eliminatoire' => null,
        'is_comptabilisee' => true,
    ]);

    $this->matEps = Matiere::create([
        'institution_id' => $this->institution->id,
        'nom' => 'EPS',
        'code' => 'EPS',
        'coefficient_defaut' => 2,
    ]);
    MatiereNiveau::create([
        'niveau_id' => $this->niveau->id,
        'matiere_id' => $this->matEps->id,
        'groupe_matiere_id' => $this->groupe->id,
        'serie' => 'Toutes',
        'coefficient' => 2,
        'note_eliminatoire' => null,
        'is_comptabilisee' => true,
    ]);

    $this->attrMaths = Attribution::create([
        'classe_id' => $this->classe->id,
        'matiere_id' => $this->matMaths->id,
        'personnel_id' => $this->personnel->id,
        'annee_scolaire_id' => $this->annee->id,
        'is_active' => true,
    ]);

    $this->attrPhysique = Attribution::create([
        'classe_id' => $this->classe->id,
        'matiere_id' => $this->matPhysique->id,
        'personnel_id' => $this->personnel->id,
        'annee_scolaire_id' => $this->annee->id,
        'is_active' => true,
    ]);

    $this->attrEps = Attribution::create([
        'classe_id' => $this->classe->id,
        'matiere_id' => $this->matEps->id,
        'personnel_id' => $this->personnel->id,
        'annee_scolaire_id' => $this->annee->id,
        'is_active' => true,
    ]);

    // Élève 1 : présent à EV1 Maths (14/20), ANJ à EV2 Maths, ANJ partout en Physique, dispensé EPS
    $this->eleveAnj = Eleve::create([
        'matricule' => 'ANJ-001',
        'nom' => 'ATANGANA',
        'prenom' => 'JEAN',
        'sexe' => 'M',
        'nationalite' => 'CAMEROUNAISE',
        'is_active' => true,
    ]);
    $this->inscAnj = Inscription::create([
        'eleve_id' => $this->eleveAnj->id,
        'classe_id' => $this->classe->id,
        'annee_scolaire_id' => $this->annee->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);

    // Élève 2 : présent EV1 Maths (12/20), Absent JUSTIFIÉ à EV2 Maths, Non Évalué en Physique
    $this->eleveAj = Eleve::create([
        'matricule' => 'ANJ-002',
        'nom' => 'MBARGA',
        'prenom' => 'ALICE',
        'sexe' => 'F',
        'nationalite' => 'CAMEROUNAISE',
        'is_active' => true,
    ]);
    $this->inscAj = Inscription::create([
        'eleve_id' => $this->eleveAj->id,
        'classe_id' => $this->classe->id,
        'annee_scolaire_id' => $this->annee->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);

    // Dispense officielle EPS pour Élève 1 avec une ligne ANJ résiduelle (la dispense doit rester prioritaire)
    DispenseEleve::create([
        'etablissement_id' => $this->etablissement->id,
        'annee_scolaire_id' => $this->annee->id,
        'inscription_id' => $this->inscAnj->id,
        'eleve_id' => $this->eleveAnj->id,
        'matiere_id' => $this->matEps->id,
        'periode_id' => $this->periode->id,
        'type_dispense' => 'medicale',
        'motif' => 'Inaptitude EPS certifiée',
        'neutraliser_coefficient' => true,
        'statut' => 'validee',
    ]);

    // Saisie des notes Élève 1
    Note::create([
        'inscription_id' => $this->inscAnj->id,
        'attribution_id' => $this->attrMaths->id,
        'evaluation_id' => $this->eval1->id,
        'valeur_note' => 14.0,
        'statut_presence' => 'present',
    ]);
    Note::create([
        'inscription_id' => $this->inscAnj->id,
        'attribution_id' => $this->attrMaths->id,
        'evaluation_id' => $this->eval2->id,
        'valeur_note' => null,
        'statut_presence' => 'absent_non_justifie',
    ]);
    Note::create([
        'inscription_id' => $this->inscAnj->id,
        'attribution_id' => $this->attrPhysique->id,
        'evaluation_id' => $this->eval1->id,
        'valeur_note' => null,
        'statut_presence' => 'absent_non_justifie',
    ]);
    Note::create([
        'inscription_id' => $this->inscAnj->id,
        'attribution_id' => $this->attrPhysique->id,
        'evaluation_id' => $this->eval2->id,
        'valeur_note' => null,
        'statut_presence' => 'absent_non_justifie',
    ]);
    Note::create([
        'inscription_id' => $this->inscAnj->id,
        'attribution_id' => $this->attrEps->id,
        'evaluation_id' => $this->eval1->id,
        'valeur_note' => null,
        'statut_presence' => 'absent_non_justifie',
    ]);

    // Saisie des notes Élève 2
    Note::create([
        'inscription_id' => $this->inscAj->id,
        'attribution_id' => $this->attrMaths->id,
        'evaluation_id' => $this->eval1->id,
        'valeur_note' => 12.0,
        'statut_presence' => 'present',
    ]);
    Note::create([
        'inscription_id' => $this->inscAj->id,
        'attribution_id' => $this->attrMaths->id,
        'evaluation_id' => $this->eval2->id,
        'valeur_note' => null,
        'statut_presence' => 'absent_justifie',
    ]);
    Note::create([
        'inscription_id' => $this->inscAj->id,
        'attribution_id' => $this->attrPhysique->id,
        'evaluation_id' => $this->eval1->id,
        'valeur_note' => null,
        'statut_presence' => 'non_evalue',
    ]);
    Note::create([
        'inscription_id' => $this->inscAj->id,
        'attribution_id' => $this->attrEps->id,
        'evaluation_id' => $this->eval1->id,
        'valeur_note' => 16.0,
        'statut_presence' => 'present',
    ]);
});

test('on peut activer et desactiver le parametre absence_non_justifiee_zero via les parametres etablissement', function () {
    actingAs($this->adminUser);

    // Valeur par défaut : true (une absence non justifiée vaut 0/20 par défaut)
    expect($this->etablissement->fresh()->compteAbsenceNonJustifieeCommeZero())->toBeTrue();

    $payload = [
        'code' => $this->etablissement->code,
        'nom' => $this->etablissement->nom,
        'statut_juridique' => $this->etablissement->statut_juridique,
        'ordre_enseignement' => $this->etablissement->ordre_enseignement,
        'mode_bulletin_defaut' => 'sans_competences',
        'type_calcul_trimestre' => 'arithmetique',
        'seuil_absences_decheance_mentions' => 40,
        'verrou_solvabilite_actif' => false,
        'seuil_classement_actif' => true,
        'mode_seuil_classement' => 'pourcentage',
        'seuil_classement_valeur' => 60,
        'absence_non_justifiee_zero' => false,
    ];

    // Désactivation manuelle
    $this->put(route('administration.etablissements.settings.update', $this->etablissement), $payload)
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($this->etablissement->fresh()->compteAbsenceNonJustifieeCommeZero())->toBeFalse();

    // Réactivation
    $payload['absence_non_justifiee_zero'] = true;
    $this->put(route('administration.etablissements.settings.update', $this->etablissement), $payload)
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($this->etablissement->fresh()->compteAbsenceNonJustifieeCommeZero())->toBeTrue();
});

test('en mode neutralisation (false), les absences non justifiees restent exclues des moyennes trimestrielles et sequentielles', function () {
    $this->etablissement->update(['absence_non_justifiee_zero' => false]);
    $this->classe->refresh();

    $service = app(BulletinCalculationService::class);

    // 1. Trimestriel
    $resTrim = $service->calculerTrimestre($this->classe, $this->periode);
    $elAnj = collect($resTrim['eleves'])->firstWhere('inscription_id', $this->inscAnj->id);

    expect($resTrim['absence_non_justifiee_zero'])->toBeFalse()
        ->and($elAnj['lignes_matieres'][$this->attrMaths->id]['moyenne'])->toBe(14.0)
        ->and($elAnj['lignes_matieres'][$this->attrMaths->id]['notes_evaluations'][$this->eval2->id]['compte_comme_zero'])->toBeFalse()
        ->and($elAnj['lignes_matieres'][$this->attrPhysique->id]['moyenne'])->toBeNull()
        ->and($elAnj['total_coefficients'])->toBe(4.0)
        ->and($elAnj['moyenne_generale'])->toBe(14.0);

    // 2. Séquentiel sur EV2 (ANJ en Maths et Physique)
    $resSeq = $service->calculerSequentiel($this->classe, $this->eval2);
    $elAnjSeq = collect($resSeq['eleves'])->firstWhere('inscription_id', $this->inscAnj->id);

    expect($elAnjSeq['lignes_matieres'][$this->attrMaths->id]['note'])->toBeNull()
        ->and($elAnjSeq['lignes_matieres'][$this->attrMaths->id]['compte_comme_zero'])->toBeFalse()
        ->and($elAnjSeq['total_coefficients'])->toBe(0.0);
});

test('en mode 0/20 (true), les ANJ comptent comme 0/20 sans penaliser les absences justifiees, NE ni dispenses', function () {
    $this->etablissement->update(['absence_non_justifiee_zero' => true]);
    $this->classe->refresh();

    $service = app(BulletinCalculationService::class);

    // 1. Trimestriel :
    // Élève 1 : Maths = (14 + 0)/2 = 7.00 (coef 4 => 28 pts), Physique = (0 + 0)/2 = 0.00 (coef 2 => 0 pt), EPS = dispensé (coef 0)
    // => Total = 28 pts / 6 coefs = 4.67
    $resTrim = $service->calculerTrimestre($this->classe, $this->periode);
    $elAnj = collect($resTrim['eleves'])->firstWhere('inscription_id', $this->inscAnj->id);
    $elAj = collect($resTrim['eleves'])->firstWhere('inscription_id', $this->inscAj->id);

    expect($resTrim['absence_non_justifiee_zero'])->toBeTrue()
        ->and($elAnj['lignes_matieres'][$this->attrMaths->id]['moyenne'])->toBe(7.0)
        ->and($elAnj['lignes_matieres'][$this->attrMaths->id]['notes_evaluations'][$this->eval2->id]['compte_comme_zero'])->toBeTrue()
        ->and($elAnj['lignes_matieres'][$this->attrPhysique->id]['moyenne'])->toBe(0.0)
        ->and($elAnj['lignes_matieres'][$this->attrPhysique->id]['points'])->toBe(0.0)
        ->and($elAnj['lignes_matieres'][$this->attrPhysique->id]['est_eliminatoire'])->toBeFalse()
        ->and($elAnj['lignes_matieres'][$this->attrPhysique->id]['appreciation'])->toBe('Absent non justifié')
        ->and($elAnj['lignes_matieres'][$this->attrEps->id]['is_dispense'])->toBeTrue()
        ->and($elAnj['lignes_matieres'][$this->attrEps->id]['moyenne'])->toBeNull()
        ->and($elAnj['total_points'])->toBe(28.0)
        ->and($elAnj['total_coefficients'])->toBe(6.0)
        ->and($elAnj['moyenne_generale'])->toBe(4.67);

    // Élève 2 : Absence JUSTIFIÉE à EV2 Maths + Non Évalué en Physique => AUCUNE pénalité 0/20
    expect($elAj['lignes_matieres'][$this->attrMaths->id]['moyenne'])->toBe(12.0)
        ->and($elAj['lignes_matieres'][$this->attrMaths->id]['notes_evaluations'][$this->eval2->id]['compte_comme_zero'])->toBeFalse()
        ->and($elAj['lignes_matieres'][$this->attrPhysique->id]['moyenne'])->toBeNull()
        ->and($elAj['total_coefficients'])->toBe(6.0); // Maths (4) + EPS (2)

    // Rendu Blade Trimestriel : affiche Abs.NJ (0) pour l'élève ANJ et Abs.J pour l'élève AJ
    $htmlTrimAnj = view('bulletins.bulletin_trimestriel', [
        'classe' => $resTrim['classe'],
        'periode' => $resTrim['periode'],
        'annee_scolaire' => $resTrim['annee_scolaire'],
        'mode_bulletin' => 'sans_competences',
        'stats_classe' => $resTrim['stats_classe'],
        'eleve' => $elAnj,
    ])->render();

    $htmlTrimAj = view('bulletins.bulletin_trimestriel', [
        'classe' => $resTrim['classe'],
        'periode' => $resTrim['periode'],
        'annee_scolaire' => $resTrim['annee_scolaire'],
        'mode_bulletin' => 'sans_competences',
        'stats_classe' => $resTrim['stats_classe'],
        'eleve' => $elAj,
    ])->render();

    expect($htmlTrimAnj)->toContain('0.00')
        ->and($htmlTrimAnj)->toContain('Abs.NJ')
        ->and($htmlTrimAj)->toContain('Abs.J')
        ->and($htmlTrimAj)->not->toContain('Abs.NJ');

    // 2. Séquentiel sur EV2 (ANJ en Maths et Physique pour Élève 1 ; AJ en Maths pour Élève 2)
    $resSeq = $service->calculerSequentiel($this->classe, $this->eval2);
    $elAnjSeq = collect($resSeq['eleves'])->firstWhere('inscription_id', $this->inscAnj->id);
    $elAjSeq = collect($resSeq['eleves'])->firstWhere('inscription_id', $this->inscAj->id);

    expect($resSeq['absence_non_justifiee_zero'])->toBeTrue()
        ->and($elAnjSeq['lignes_matieres'][$this->attrMaths->id]['note'])->toBe(0.0)
        ->and($elAnjSeq['lignes_matieres'][$this->attrMaths->id]['compte_comme_zero'])->toBeTrue()
        ->and($elAnjSeq['lignes_matieres'][$this->attrMaths->id]['est_eliminatoire'])->toBeFalse()
        ->and($elAnjSeq['lignes_matieres'][$this->attrMaths->id]['appreciation'])->toBe('Absent non justifié')
        ->and($elAnjSeq['lignes_matieres'][$this->attrPhysique->id]['note'])->toBe(0.0)
        ->and($elAnjSeq['total_coefficients'])->toBe(6.0)
        ->and($elAnjSeq['moyenne_generale'])->toBe(0.0)
        ->and($elAjSeq['lignes_matieres'][$this->attrMaths->id]['note'])->toBeNull();

    // Rendu Blade Séquentiel : affiche Abs.NJ (0)
    $htmlSeq = view('bulletins.bulletin_sequentiel', [
        'classe' => $resSeq['classe'],
        'evaluation' => $resSeq['evaluation'],
        'periode' => $resSeq['periode'],
        'annee_scolaire' => $resSeq['annee_scolaire'],
        'mode_bulletin' => 'sans_competences',
        'stats_classe' => $resSeq['stats_classe'],
        'eleve' => $elAnjSeq,
    ])->render();

    expect($htmlSeq)->toContain('0.00')
        ->and($htmlSeq)->toContain('Abs.NJ');

    // 3. Annuel : hérite des moyennes trimestrielles pénalisées (7.00 en Maths, 0.00 en Physique)
    $resAnn = $service->calculerAnnuel($this->classe, $this->annee);
    $elAnjAnn = collect($resAnn['eleves'])->firstWhere('inscription_id', $this->inscAnj->id);

    expect($resAnn['absence_non_justifiee_zero'])->toBeTrue()
        ->and($elAnjAnn['lignes_matieres'][$this->attrMaths->id]['moyenne'])->toBe(7.0)
        ->and($elAnjAnn['lignes_matieres'][$this->attrPhysique->id]['moyenne'])->toBe(0.0)
        ->and($elAnjAnn['lignes_matieres'][$this->attrPhysique->id]['est_eliminatoire'])->toBeFalse()
        ->and($elAnjAnn['moyenne_generale'])->toBe(4.67);
});

test('les releves de notes, le babillard PDF et la grille de saisie respectent absence_non_justifiee_zero', function () {
    $this->etablissement->update(['absence_non_justifiee_zero' => true]);
    actingAs($this->adminUser);

    // 1. Grille de saisie JSON : renvoie absence_non_justifiee_zero = true
    $this->getJson(route('administration.notes.grille', [
        'attribution_id' => $this->attrMaths->id,
        'evaluation_id' => $this->eval2->id,
    ]))
        ->assertOk()
        ->assertJsonPath('absence_non_justifiee_zero', true);

    // 2. Relevé de notes Inertia : Élève 1 (14 + ANJ) => moyenne 7 ; Élève 2 (12 + AJ) => moyenne 12
    $this->get(route('administration.notes.releves.index', [
        'classe_id' => $this->classe->id,
        'attribution_id' => $this->attrMaths->id,
        'annee_id' => $this->annee->id,
        'periode_id' => $this->periode->id,
        'mode' => 'rempli',
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('administration/notes/releves')
            ->where('absenceNonJustifieeZero', true)
            ->where('eleves.0.moyenne', 7)
            ->where('eleves.1.moyenne', 12)
        );

    // 3. Relevé PDF : affiche ABS (0) et moyenne 7.00
    $capturedReleve = null;
    $mockWrapper = Mockery::mock(DomPdfWrapper::class);
    $mockWrapper->shouldReceive('setPaper')->once()->with('a4', 'landscape')->andReturnSelf();
    $mockWrapper->shouldReceive('stream')->once()->andReturn(response('%PDF-1.4 mock', 200, ['Content-Type' => 'application/pdf']));

    Pdf::shouldReceive('loadView')
        ->once()
        ->with('pdf.releve-notes', Mockery::on(function (array $data) use (&$capturedReleve) {
            $capturedReleve = $data;

            return true;
        }))
        ->andReturn($mockWrapper);

    $this->get(route('administration.notes.releves.pdf', [
        'classe_id' => $this->classe->id,
        'attribution_id' => $this->attrMaths->id,
        'annee_id' => $this->annee->id,
        'periode_id' => $this->periode->id,
        'mode' => 'rempli',
    ]))->assertOk();

    $htmlReleve = view('pdf.releve-notes', $capturedReleve)->render();
    expect($htmlReleve)
        ->toContain('ABS (0)')
        ->toContain('7.00')
        ->toContain('ABS J')
        ->toContain('12.00');

    // 4. État de remplissage classe (Babillard) PDF : affiche ABS (0) pour Physique Élève 1 et 7,0 pour Maths
    $capturedEtat = null;
    $mockWrapper2 = Mockery::mock(DomPdfWrapper::class);
    $mockWrapper2->shouldReceive('setPaper')->once()->with('a4', 'landscape')->andReturnSelf();
    $mockWrapper2->shouldReceive('stream')->once()->andReturn(response('%PDF-1.4 mock', 200, ['Content-Type' => 'application/pdf']));

    Pdf::shouldReceive('loadView')
        ->once()
        ->with('pdf.etat_remplissage_classe', Mockery::on(function (array $data) use (&$capturedEtat) {
            $capturedEtat = $data;

            return true;
        }))
        ->andReturn($mockWrapper2);

    $this->get(route('administration.notes.releves.etat-remplissage', [
        'classe_id' => $this->classe->id,
        'annee_id' => $this->annee->id,
        'periode_id' => $this->periode->id,
    ]))->assertOk();

    $htmlEtat = view('pdf.etat_remplissage_classe', $capturedEtat)->render();
    expect($htmlEtat)
        ->toContain('0,0<br><span style="font-size: 4.8pt;">ABS</span>')
        ->toContain('7,0');
});
