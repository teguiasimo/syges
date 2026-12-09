<?php

use App\Models\AnneeScolaire;
use App\Models\Attribution;
use App\Models\Classe;
use App\Models\Cycle;
use App\Models\Departement;
use App\Models\Eleve;
use App\Models\Etablissement;
use App\Models\Evaluation;
use App\Models\Inscription;
use App\Models\Institution;
use App\Models\Matiere;
use App\Models\Niveau;
use App\Models\Note;
use App\Models\Periode;
use App\Models\Personnel;
use App\Models\Section;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdfWrapper;
use Database\Seeders\DatabaseSeeder;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    // Initialisation de la matrice de permissions et des rôles
    $this->seed(DatabaseSeeder::class);

    // Création de l'infrastructure multi-tenant minimale
    $this->institution = Institution::create([
        'nom' => 'Groupe Scolaire Excellence',
        'code' => 'GSE',
    ]);

    $this->etablissement = Etablissement::create([
        'institution_id' => $this->institution->id,
        'nom' => 'Campus Principal',
        'code' => 'CAMP-PRI',
        'is_active' => true,
    ]);

    $this->annee = AnneeScolaire::create([
        'code' => '2026-2027',
        'nom' => '2026-2027',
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
        'nom' => 'Secondaire Général',
        'code' => 'CYC1',
        'numero' => 1,
    ]);

    $this->niveau = Niveau::create([
        'cycle_id' => $this->cycle->id,
        'nom' => '3ème',
        'code' => 'NIV3',
        'ordre' => 3,
    ]);

    $this->classe = Classe::create([
        'etablissement_id' => $this->etablissement->id,
        'niveau_id' => $this->niveau->id,
        'nom' => '3ème A',
        'code' => '3A',
        'capacite_max' => 50,
        'is_active' => true,
    ]);

    $this->departement = Departement::create([
        'institution_id' => $this->institution->id,
        'nom' => 'Informatique',
        'code' => 'INFO',
    ]);

    $this->matiere = Matiere::create([
        'nom' => 'Informatique Fondamentale',
        'code' => 'INF101',
    ]);

    // Création de l'enseignant et de son compte utilisateur
    $this->teacherUser = User::factory()->create([
        'name' => 'Professeur Informatique',
        'email' => 'prof.info@syges.local',
        'login' => 'profinfo',
        'etablissement_id' => $this->etablissement->id,
        'is_active' => true,
    ]);
    $this->teacherUser->assignRole('enseignant');

    $this->personnel = Personnel::create([
        'matricule' => 'ENS-2026-001',
        'user_id' => $this->teacherUser->id,
        'etablissement_id' => $this->etablissement->id,
        'departement_id' => $this->departement->id,
        'nom' => 'Professeur',
        'prenom' => 'Informatique',
        'sexe' => 'M',
        'telephone' => '+237690000001',
        'email' => 'prof.info@syges.local',
        'fonction_principale' => 'Enseignant',
        'type_contrat' => 'Permanent',
        'date_embauche' => '2026-09-01',
        'statut' => 'actif',
        'is_enseignant' => true,
    ]);

    // Attribution de cours à cet enseignant
    $this->attribution = Attribution::create([
        'annee_scolaire_id' => $this->annee->id,
        'personnel_id' => $this->personnel->id,
        'classe_id' => $this->classe->id,
        'matiere_id' => $this->matiere->id,
        'volume_horaire_reel' => 4,
        'is_active' => true,
    ]);

    // Période et évaluation
    $this->periode = Periode::create([
        'etablissement_id' => $this->etablissement->id,
        'annee_scolaire_id' => $this->annee->id,
        'nom' => 'Trimestre 1',
        'code' => 'T1',
        'numero' => 1,
        'date_debut' => '2026-09-01',
        'date_fin' => '2026-11-30',
        'is_active' => true,
    ]);

    $this->evaluation = Evaluation::create([
        'periode_id' => $this->periode->id,
        'nom' => 'Séquence 1',
        'code' => 'SEQ1',
        'ordre' => 1,
        'date_debut' => '2026-10-15',
        'date_fin' => '2026-10-20',
        'pourcentage' => 100,
        'is_active' => true,
    ]);
});

test('le rôle enseignant ne possède que des permissions pédagogiques strictes', function () {
    $teacherRole = Role::findByName('enseignant', 'web');
    $permissions = $teacherRole->permissions->pluck('name')->toArray();

    // Doit avoir :
    expect($permissions)->toContain('notes.view')
        ->toContain('notes.create')
        ->toContain('releves_notes.view')
        ->toContain('releves_notes.print')
        ->toContain('progression.view')
        ->toContain('emplois_du_temps.view');

    // Ne doit absolument PAS avoir :
    expect($permissions)->not->toContain('institutions.view')
        ->not->toContain('etablissements.view')
        ->not->toContain('matieres.view')
        ->not->toContain('eleves.view')
        ->not->toContain('attributions.view')
        ->not->toContain('bulletins.view')
        ->not->toContain('finances.view')
        ->not->toContain('discipline.view');
});

test('un enseignant accède au tableau de bord sans aucune fuite financière ni administrative', function () {
    $this->actingAs($this->teacherUser);

    $response = $this->get(route('dashboard'));
    $response->assertOk();

    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('hasAccess', true)
        ->where('isEnseignantDashboard', true)
        ->where('finances', null)
        ->where('demographie', null)
        ->where('pedagogie', null)
        ->has('enseignantStats', fn (Assert $stats) => $stats
            ->where('matricule', 'ENS-2026-001')
            ->where('totalClasses', 1)
            ->where('totalHeures', 4)
            ->has('attributions', 1)
            ->etc()
        )
    );
});

test('un enseignant se voit refuser l\'accès aux modules administratifs', function () {
    $this->actingAs($this->teacherUser);

    // Tentative d'accès à la structure et au campus
    $responseInst = $this->get(route('administration.institution.index'));
    $responseInst->assertForbidden();

    // Tentative d'accès au catalogue des matières
    $responseMat = $this->get(route('administration.matieres.index'));
    $responseMat->assertForbidden();

    // Tentative d'accès aux inscriptions élèves
    $responseEleves = $this->get(route('administration.eleves.index'));
    $responseEleves->assertForbidden();

    // Tentative d'accès aux bulletins scolaires
    $responseBulletins = $this->get(route('administration.bulletins.index'));
    $responseBulletins->assertForbidden();
});

test('un enseignant peut accéder à la consultation des relevés de notes pour ses cours', function () {
    $this->actingAs($this->teacherUser);

    $response = $this->get(route('administration.notes.releves.index', [
        'attribution_id' => $this->attribution->id,
        'annee_id' => $this->annee->id,
    ]));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('administration/notes/releves')
        ->has('attributions', 1)
        ->where('selectedAttribution.id', $this->attribution->id)
    );
});

test('un enseignant peut exporter sa fiche de relevé de notes au format PDF officiel', function () {
    $this->actingAs($this->teacherUser);

    $response = $this->get(route('administration.notes.releves.pdf', [
        'attribution_id' => $this->attribution->id,
        'annee_id' => $this->annee->id,
        'mode' => 'vierge',
    ]));

    $response->assertOk();
    expect($response->headers->get('content-type'))->toBe('application/pdf');
});

test('un enseignant ne peut pas exporter le relevé de notes d\'un autre enseignant', function () {
    // Création d'un second enseignant et d'une autre attribution
    $otherTeacher = User::factory()->create([
        'etablissement_id' => $this->etablissement->id,
    ]);
    $otherTeacher->assignRole('enseignant');

    $otherPersonnel = Personnel::create([
        'matricule' => 'ENS-2026-002',
        'user_id' => $otherTeacher->id,
        'etablissement_id' => $this->etablissement->id,
        'nom' => 'Autre',
        'prenom' => 'Prof',
        'sexe' => 'M',
        'telephone' => '+237690000002',
        'fonction_principale' => 'Enseignant',
        'type_contrat' => 'Permanent',
        'date_embauche' => '2026-09-01',
        'statut' => 'actif',
        'is_enseignant' => true,
    ]);

    $otherMatiere = Matiere::create([
        'nom' => 'Mathématiques',
        'code' => 'MATH101',
    ]);

    $otherAttribution = Attribution::create([
        'annee_scolaire_id' => $this->annee->id,
        'personnel_id' => $otherPersonnel->id,
        'classe_id' => $this->classe->id,
        'matiere_id' => $otherMatiere->id,
        'volume_horaire_reel' => 2,
        'is_active' => true,
    ]);

    // L'enseignant 1 essaie de tirer le relevé de l'enseignant 2
    $this->actingAs($this->teacherUser);

    $response = $this->get(route('administration.notes.releves.pdf', [
        'attribution_id' => $otherAttribution->id,
        'annee_id' => $this->annee->id,
    ]));

    // Doit être interdit (403)
    $response->assertForbidden();
});

test('un enseignant peut exporter une fiche de notation vierge polyvalente pour une classe où il enseigne sans sélectionner de matière', function () {
    $this->actingAs($this->teacherUser);

    // Export PDF pour la classe sans attribution (fiche polyvalente à photocopier)
    $response = $this->get(route('administration.notes.releves.pdf', [
        'classe_id' => $this->classe->id,
        'annee_id' => $this->annee->id,
        'mode' => 'vierge',
    ]));

    $response->assertOk();
    expect($response->headers->get('content-type'))->toBe('application/pdf');
});

test('calcule les moyennes et affiche correctement les notes saisies avec statut_presence present dans le relevé et son PDF', function () {
    $eval2 = Evaluation::create([
        'periode_id' => $this->periode->id,
        'nom' => 'Séquence 2',
        'code' => 'SEQ2',
        'ordre' => 2,
        'date_debut' => '2026-11-05',
        'date_fin' => '2026-11-10',
        'pourcentage' => 100,
        'is_active' => true,
    ]);

    $eleve1 = Eleve::create([
        'matricule' => 'REL-001',
        'nom' => 'ATANGANA',
        'prenom' => 'JEAN',
        'sexe' => 'M',
        'nationalite' => 'CAMEROUNAISE',
        'is_active' => true,
    ]);
    $ins1 = Inscription::create([
        'eleve_id' => $eleve1->id,
        'classe_id' => $this->classe->id,
        'annee_scolaire_id' => $this->annee->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);

    $eleve2 = Eleve::create([
        'matricule' => 'REL-002',
        'nom' => 'BELLA',
        'prenom' => 'MARIE',
        'sexe' => 'F',
        'nationalite' => 'CAMEROUNAISE',
        'is_active' => true,
    ]);
    $ins2 = Inscription::create([
        'eleve_id' => $eleve2->id,
        'classe_id' => $this->classe->id,
        'annee_scolaire_id' => $this->annee->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);

    Note::create([
        'inscription_id' => $ins1->id,
        'attribution_id' => $this->attribution->id,
        'evaluation_id' => $this->evaluation->id,
        'valeur_note' => 12.00,
        'statut_presence' => 'present',
    ]);
    Note::create([
        'inscription_id' => $ins1->id,
        'attribution_id' => $this->attribution->id,
        'evaluation_id' => $eval2->id,
        'valeur_note' => 16.00,
        'statut_presence' => 'present',
    ]);
    Note::create([
        'inscription_id' => $ins2->id,
        'attribution_id' => $this->attribution->id,
        'evaluation_id' => $this->evaluation->id,
        'valeur_note' => null,
        'statut_presence' => 'absent_justifie',
    ]);
    Note::create([
        'inscription_id' => $ins2->id,
        'attribution_id' => $this->attribution->id,
        'evaluation_id' => $eval2->id,
        'valeur_note' => null,
        'statut_presence' => 'absent_non_justifie',
    ]);

    $this->actingAs($this->teacherUser);

    // 1. Page Inertia : moyenne multi-séquences calculée (14.0 pour ins1 ; 0.0 pour ins2 car ANJ vaut 0/20 par défaut)
    $indexResponse = $this->get(route('administration.notes.releves.index', [
        'classe_id' => $this->classe->id,
        'attribution_id' => $this->attribution->id,
        'annee_id' => $this->annee->id,
        'periode_id' => $this->periode->id,
        'mode' => 'rempli',
    ]));

    $indexResponse->assertOk();
    $indexResponse->assertInertia(fn (Assert $page) => $page
        ->component('administration/notes/releves')
        ->where('absenceNonJustifieeZero', true)
        ->where('eleves.0.moyenne', 14)
        ->where('eleves.1.moyenne', 0)
    );

    // 2. Capture des données transmises à la vue PDF releve-notes en mode rempli
    $capturedData = null;
    $mockWrapper = Mockery::mock(DomPdfWrapper::class);
    $mockWrapper->shouldReceive('setPaper')->once()->with('a4', 'landscape')->andReturnSelf();
    $mockWrapper->shouldReceive('stream')->once()->andReturn(response('%PDF-1.4 mock', 200, ['Content-Type' => 'application/pdf']));

    Pdf::shouldReceive('loadView')
        ->once()
        ->with('pdf.releve-notes', Mockery::on(function (array $data) use (&$capturedData) {
            $capturedData = $data;

            return true;
        }))
        ->andReturn($mockWrapper);

    $pdfResponse = $this->get(route('administration.notes.releves.pdf', [
        'classe_id' => $this->classe->id,
        'attribution_id' => $this->attribution->id,
        'annee_id' => $this->annee->id,
        'periode_id' => $this->periode->id,
        'mode' => 'rempli',
    ]));

    $pdfResponse->assertOk();
    expect($capturedData)->not->toBeNull();

    $html = view('pdf.releve-notes', $capturedData)->render();
    expect($html)
        ->toContain('12.00')
        ->toContain('16.00')
        ->toContain('14.00')
        ->toContain('ABS J')
        ->toContain('ABS (0)')
        ->not->toContain('absent_justifie')
        ->not->toContain('absent_non_justifie');
});

test('affiche les notes present (y compris 0,0), les absences et le taux de remplissage réel dans le babillard PDF sans fuite inter-périodes', function () {
    // 4 élèves couvrant : note positive, note 0.00 réelle, absence justifiée, non évalué + 1 élève sans saisie
    $students = [
        ['mat' => 'ETAT-01', 'nom' => 'ABENA', 'val' => 15.5, 'statut' => 'present'],
        ['mat' => 'ETAT-02', 'nom' => 'BIKOE', 'val' => 0.0, 'statut' => 'present'],
        ['mat' => 'ETAT-03', 'nom' => 'DIKOUME', 'val' => null, 'statut' => 'absent_justifie'],
        ['mat' => 'ETAT-04', 'nom' => 'ESSOMBA', 'val' => null, 'statut' => 'non_evalue'],
        ['mat' => 'ETAT-05', 'nom' => 'FOTSO', 'val' => null, 'statut' => null],
    ];

    foreach ($students as $st) {
        $eleve = Eleve::create([
            'matricule' => $st['mat'],
            'nom' => $st['nom'],
            'prenom' => 'TEST',
            'sexe' => 'M',
            'nationalite' => 'CAMEROUNAISE',
            'is_active' => true,
        ]);
        $ins = Inscription::create([
            'eleve_id' => $eleve->id,
            'classe_id' => $this->classe->id,
            'annee_scolaire_id' => $this->annee->id,
            'etablissement_id' => $this->etablissement->id,
            'date_inscription' => '2026-09-02',
            'statut' => 'validee',
        ]);

        if ($st['statut'] !== null) {
            Note::create([
                'inscription_id' => $ins->id,
                'attribution_id' => $this->attribution->id,
                'evaluation_id' => $this->evaluation->id,
                'valeur_note' => $st['val'],
                'statut_presence' => $st['statut'],
            ]);
        }
    }

    $this->actingAs($this->teacherUser);

    $capturedData = null;
    $mockWrapper = Mockery::mock(DomPdfWrapper::class);
    $mockWrapper->shouldReceive('setPaper')->once()->with('a4', 'landscape')->andReturnSelf();
    $mockWrapper->shouldReceive('stream')->once()->andReturn(response('%PDF-1.4 mock', 200, ['Content-Type' => 'application/pdf']));

    Pdf::shouldReceive('loadView')
        ->once()
        ->with('pdf.etat_remplissage_classe', Mockery::on(function (array $data) use (&$capturedData) {
            $capturedData = $data;

            return true;
        }))
        ->andReturn($mockWrapper);

    $response = $this->get(route('administration.notes.releves.etat-remplissage', [
        'classe_id' => $this->classe->id,
        'annee_id' => $this->annee->id,
        'evaluation_id' => $this->evaluation->id,
    ]));

    $response->assertOk();
    expect($capturedData)->not->toBeNull();

    // 3 saisies effectives sur 5 élèves (15.5, 0.0, ABS J) = 60.0 % ; N.E. et vide non comptés comme saisis
    expect($capturedData['stats']['notes_saisies'])->toBe(3)
        ->and($capturedData['stats']['taux_remplissage'])->toBe(60.0)
        ->and($capturedData['stats']['moyenne_classe'])->toBe(7.75)
        ->and($capturedData['stats']['nb_admis'])->toBe(1)
        ->and($capturedData['stats']['taux_reussite'])->toBe(50.0)
        ->and($capturedData['dateGeneration'])->toMatch('/^\d{2}-\d{2}-\d{4} \d{2}:\d{2}$/');

    $html = view('pdf.etat_remplissage_classe', $capturedData)->render();
    expect($html)
        ->toContain('15,5')
        ->toContain('0,0')
        ->toContain('ABS J')
        ->toContain('N.E.')
        ->toContain('60%');

    // Vérifie qu'une période vide (sans évaluation) ne fait pas fuiter les notes de la Séquence 1
    $emptyPeriode = Periode::create([
        'etablissement_id' => $this->etablissement->id,
        'annee_scolaire_id' => $this->annee->id,
        'nom' => 'Trimestre 2',
        'code' => 'T2',
        'numero' => 2,
        'date_debut' => '2026-12-01',
        'date_fin' => '2027-03-01',
        'is_active' => true,
    ]);

    $emptyCaptured = null;
    $mockEmpty = Mockery::mock(DomPdfWrapper::class);
    $mockEmpty->shouldReceive('setPaper')->once()->with('a4', 'landscape')->andReturnSelf();
    $mockEmpty->shouldReceive('stream')->once()->andReturn(response('%PDF-1.4 mock', 200, ['Content-Type' => 'application/pdf']));

    Pdf::shouldReceive('loadView')
        ->once()
        ->with('pdf.etat_remplissage_classe', Mockery::on(function (array $data) use (&$emptyCaptured) {
            $emptyCaptured = $data;

            return true;
        }))
        ->andReturn($mockEmpty);

    $emptyResponse = $this->get(route('administration.notes.releves.etat-remplissage', [
        'classe_id' => $this->classe->id,
        'annee_id' => $this->annee->id,
        'periode_id' => $emptyPeriode->id,
    ]));

    $emptyResponse->assertOk();
    expect($emptyCaptured['stats']['notes_saisies'])->toBe(0)
        ->and($emptyCaptured['stats']['notes_attendues'])->toBe(0);
});

test('calcule le taux de remplissage réel sur toutes les évaluations du trimestre et signale les saisies partielles (*)', function () {
    $eval2 = Evaluation::create([
        'periode_id' => $this->periode->id,
        'nom' => 'Séquence 2',
        'code' => 'SEQ2',
        'ordre' => 2,
        'date_debut' => '2026-11-05',
        'date_fin' => '2026-11-10',
        'pourcentage' => 100,
        'is_active' => true,
    ]);

    $eleveComplet = Eleve::create([
        'matricule' => 'TRIM-01',
        'nom' => 'ATANGANA',
        'prenom' => 'COMPLET',
        'sexe' => 'M',
        'nationalite' => 'CAMEROUNAISE',
        'is_active' => true,
    ]);
    $insComplet = Inscription::create([
        'eleve_id' => $eleveComplet->id,
        'classe_id' => $this->classe->id,
        'annee_scolaire_id' => $this->annee->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);

    $elevePartiel = Eleve::create([
        'matricule' => 'TRIM-02',
        'nom' => 'BELLA',
        'prenom' => 'PARTIELLE',
        'sexe' => 'F',
        'nationalite' => 'CAMEROUNAISE',
        'is_active' => true,
    ]);
    $insPartiel = Inscription::create([
        'eleve_id' => $elevePartiel->id,
        'classe_id' => $this->classe->id,
        'annee_scolaire_id' => $this->annee->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);

    // Élève 1 : 2/2 séquences saisies (moyenne 14.0, non partielle)
    Note::create([
        'inscription_id' => $insComplet->id,
        'attribution_id' => $this->attribution->id,
        'evaluation_id' => $this->evaluation->id,
        'valeur_note' => 12.0,
        'statut_presence' => 'present',
    ]);
    Note::create([
        'inscription_id' => $insComplet->id,
        'attribution_id' => $this->attribution->id,
        'evaluation_id' => $eval2->id,
        'valeur_note' => 16.0,
        'statut_presence' => 'present',
    ]);

    // Élève 2 : 1/2 séquence saisie (Séquence 2 oubliée -> moyenne partielle 14.0 marquée *)
    Note::create([
        'inscription_id' => $insPartiel->id,
        'attribution_id' => $this->attribution->id,
        'evaluation_id' => $this->evaluation->id,
        'valeur_note' => 14.0,
        'statut_presence' => 'present',
    ]);

    $this->actingAs($this->teacherUser);

    $capturedData = null;
    $mockWrapper = Mockery::mock(DomPdfWrapper::class);
    $mockWrapper->shouldReceive('setPaper')->once()->with('a4', 'landscape')->andReturnSelf();
    $mockWrapper->shouldReceive('stream')->once()->andReturn(response('%PDF-1.4 mock', 200, ['Content-Type' => 'application/pdf']));

    Pdf::shouldReceive('loadView')
        ->once()
        ->with('pdf.etat_remplissage_classe', Mockery::on(function (array $data) use (&$capturedData) {
            $capturedData = $data;

            return true;
        }))
        ->andReturn($mockWrapper);

    $response = $this->get(route('administration.notes.releves.etat-remplissage', [
        'classe_id' => $this->classe->id,
        'annee_id' => $this->annee->id,
        'periode_id' => $this->periode->id,
    ]));

    $response->assertOk();
    expect($capturedData)->not->toBeNull();

    // 3 notes saisies sur 4 attendues (2 élèves × 1 matière × 2 évaluations) = 75.0 % (jamais un faux 100 %)
    expect($capturedData['stats']['is_multi_evaluation'])->toBeTrue()
        ->and($capturedData['stats']['nb_evaluations'])->toBe(2)
        ->and($capturedData['stats']['notes_saisies'])->toBe(3)
        ->and($capturedData['stats']['notes_attendues'])->toBe(4)
        ->and($capturedData['stats']['taux_remplissage'])->toBe(75.0)
        ->and($capturedData['stats']['nb_cellules_partielles'])->toBe(1)
        ->and($capturedData['stats']['matieres_stats'][$this->attribution->id]['taux'])->toBe(75.0)
        ->and($capturedData['stats']['matieres_stats'][$this->attribution->id]['attendues'])->toBe(4);

    // Vérifie le drapeau partielle par élève (ATANGANA complet = false, BELLA partielle = true)
    $elevesByMat = collect($capturedData['eleves'])->keyBy('matricule');
    expect($elevesByMat['TRIM-01']['notes'][$this->attribution->id]['partielle'])->toBeFalse()
        ->and($elevesByMat['TRIM-02']['notes'][$this->attribution->id]['partielle'])->toBeTrue();

    // Vérifie le rendu PDF : titre récapitulatif, 75%, astérisque (*) et légende dédiée
    $html = view('pdf.etat_remplissage_classe', $capturedData)->render();
    expect($html)
        ->toContain('Babillard Récapitulatif')
        ->toContain('Moy. Séquence 1 + Séquence 2')
        ->toContain('3 / 4')
        ->toContain('75%')
        ->toContain('<sup class="note-partial-mark">*</sup>')
        ->toContain('Mode récapitulatif');
});
