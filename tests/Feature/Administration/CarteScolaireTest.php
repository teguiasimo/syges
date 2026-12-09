<?php

/** @var TestCase $this */

use App\Http\Controllers\Administration\CarteScolaireController;
use App\Models\AnneeScolaire;
use App\Models\Classe;
use App\Models\Cycle;
use App\Models\Eleve;
use App\Models\Etablissement;
use App\Models\Inscription;
use App\Models\Institution;
use App\Models\Niveau;
use App\Models\Section;
use App\Models\User;
use App\Services\QrCodeService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\get;
use function Pest\Laravel\post;

/**
 * Tests de fonctionnalités pour le module Cartes Scolaires & Badges d'Identité SYGES.
 *
 * Vérifie :
 * - L'affichage de la page de gestion, les KPIs photo et la langue auto par section (FR / EN).
 * - La génération des planches A4 (10 cartes/page : recto, verso, recto-verso) et badge CR-80 unitaire.
 * - Le rendu HTML unifié : 6 lignes dédiées (Sexe séparé de Classe), année hors bandeau, drapeau SVG centré.
 * - Le miroir duplex horizontal exact (y compris pour un effectif impair / carte orpheline).
 * - L'upload, le remplacement et la suppression du cachet et de la signature (anti-SVG, nettoyage disque).
 * - Les interrupteurs de portée (Cartes ON / États OFF par défaut) et l'isolation multi-campus.
 * - L'absence de toute mention hardcodée « Collège St Abraham » dans le code applicatif.
 * - Le format de date obligatoire `jj-mm-aaaa` (`d-m-Y`) sur la vérification QR publique.
 */
beforeEach(function () {
    /** @var TestCase $this */
    Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);

    $this->adminUser = User::factory()->create();
    $this->adminUser->assignRole('super-admin');

    $this->institution = Institution::create([
        'code' => 'INST-TEST',
        'nom' => 'Réseau Éducatif Pilote',
        'nom_en' => 'Pilot Educational Network',
        'devise' => 'Discipline - Travail - Succès',
        'devise_en' => 'Discipline - Work - Success',
        'delegation_regionale' => 'DÉLÉGATION RÉGIONALE DE L’OUEST',
        'delegation_regionale_en' => 'REGIONAL DELEGATION FOR THE WEST',
        'delegation_departementale' => 'DÉLÉGATION DÉPARTEMENTALE DE LA MIFI',
        'delegation_departementale_en' => 'DIVISIONAL DELEGATION FOR MIFI',
        'ville' => 'Bafoussam',
        'telephone_1' => '670000074',
    ]);

    $this->etablissement = Etablissement::create([
        'institution_id' => $this->institution->id,
        'code' => 'CAMPUS-A',
        'nom' => 'Collège Bilingue Pilote de Bafoussam',
        'nom_en' => 'Pilot Bilingual College Bafoussam',
        'statut_juridique' => 'Prive_Laic',
        'ordre_enseignement' => 'Secondaire_General',
        'nom_chef_etablissement' => 'M. KAMGA Paul',
        'telephone_1' => '670000074',
        'adresse' => 'B.P: 120 Bafoussam',
    ]);

    $this->anneeScolaire = AnneeScolaire::create([
        'nom' => '2026/2027',
        'code' => '2026-2027',
        'date_debut' => '2026-09-01',
        'date_fin' => '2027-06-30',
        'is_current' => true,
    ]);

    // Section francophone
    $this->section = Section::create([
        'etablissement_id' => $this->etablissement->id,
        'nom' => 'Section Francophone',
        'code' => 'FR',
        'langue' => 'fr',
    ]);

    $this->cycle = Cycle::create([
        'section_id' => $this->section->id,
        'nom' => 'Premier Cycle',
        'code' => 'C1',
    ]);

    $this->niveau = Niveau::create([
        'cycle_id' => $this->cycle->id,
        'nom' => 'Sixième',
        'code' => '6E',
    ]);

    $this->classe = Classe::create([
        'niveau_id' => $this->niveau->id,
        'nom' => '6EME A',
        'code' => '6E-A',
        'capacite' => 60,
    ]);

    $this->eleve = Eleve::create([
        'matricule' => '260111417',
        'nom' => 'AHOUMPE',
        'prenom' => 'BELDOUCE',
        'sexe' => 'F',
        'date_naissance' => '2014-05-16',
        'lieu_naissance' => 'BAFOUSSAM',
        'nationalite' => 'CAMEROUNAISE',
        'telephone_parent' => '677112233',
        'is_active' => true,
    ]);

    $this->inscription = Inscription::create([
        'eleve_id' => $this->eleve->id,
        'classe_id' => $this->classe->id,
        'annee_scolaire_id' => $this->anneeScolaire->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);
});

/**
 * Helper interne pour invoquer `preparerDonneesCarte` dans les assertions de structure HTML.
 */
function buildCartePayload(Inscription $inscription): array
{
    $inscription->load(['eleve', 'classe.niveau.cycle.section', 'etablissement.institution', 'anneeScolaire']);
    $controller = app(CarteScolaireController::class);
    $ref = new ReflectionMethod($controller, 'preparerDonneesCarte');
    $ref->setAccessible(true);
    $cache = [];

    return $ref->invokeArgs($controller, [$inscription, app(QrCodeService::class), &$cache]);
}

it('permet à un administrateur d’accéder à la page de gestion des cartes scolaires', function () {
    $this->withoutVite();
    actingAs($this->adminUser);

    $response = get(route('administration.eleves.cartes-scolaires'));

    $response->assertStatus(200);
    $response->assertInertia(fn ($page) => $page
        ->component('administration/eleves/cartes-scolaires')
        ->has('inscriptions', 1)
        ->where('inscriptions.0.langue_carte', 'fr')
        ->where('inscriptions.0.eleve.telephone_parent', '677112233')
        ->where('canConfigureCard', true)
        ->where('maxCardsPerBatch', CarteScolaireController::MAX_CARDS_PER_BATCH)
        ->has('stats')
        ->where('stats.total_inscrits', 1)
    );
});

it('génère avec succès les flux PDF A4 recto, verso, recto-verso et le badge unitaire CR80', function () {
    actingAs($this->adminUser);

    foreach (['recto', 'verso', 'recto_verso'] as $face) {
        $response = post(route('administration.eleves.cartes-scolaires.imprimer-planche'), [
            'inscription_ids' => [$this->inscription->id],
            'face' => $face,
        ]);

        $response->assertStatus(200);
        expect($response->headers->get('content-type'))->toContain('application/pdf');
    }

    $unitResponse = get(route('administration.eleves.carte-scolaire-pdf', ['inscription' => $this->inscription->id]));
    $unitResponse->assertStatus(200);
    expect($unitResponse->headers->get('content-type'))->toContain('application/pdf');
});

it('affiche 6 lignes dédiées distinctes (Sexe séparé de Classe), la date jj-mm-aaaa et l’étoile SVG centrée', function () {
    $carte = buildCartePayload($this->inscription);
    $html = view('cartes.partials._recto', ['c' => $carte])->render();

    // Exactement 6 lignes <tr> dans la table des informations élèves
    preg_match('/<table class="fields-table">(.*?)<\/table>/s', $html, $tableMatch);
    expect($tableMatch)->not->toBeEmpty();
    expect(substr_count($tableMatch[1], '<tr>'))->toBe(6);

    // Vérifie la présence individuelle des libellés et de la date au format jj-mm-aaaa
    expect($html)
        ->toContain('Matricule')
        ->toContain('Nom(s)')
        ->toContain('Né(e) le')
        ->toContain('16-05-2014 À BAFOUSSAM')
        ->toContain('Classe')
        ->toContain('Principal')
        ->toContain('Sexe')
        ->toContain('ANNÉE SCOLAIRE 2026/2027')
        ->toContain('M. KAMGA Paul');

    // Vérifie que l'étoile jaune du drapeau camerounais SVG est centrée optiquement (y=21.14 .. 38.87 sur H=60)
    $decodedFlag = base64_decode(str_replace('data:image/svg+xml;base64,', '', $carte['flag_svg_base64']));
    expect($decodedFlag)
        ->toContain('#007A5E')
        ->toContain('#CE1126')
        ->toContain('#FCD116')
        ->toContain('45,21.14')
        ->toContain('50.76,38.87');
});

it('adapte automatiquement les libellés en anglais pour une section anglophone tout en gardant l’en-tête bilingue', function () {
    $sectionEn = Section::create([
        'etablissement_id' => $this->etablissement->id,
        'nom' => 'Section Anglophone',
        'code' => 'EN',
        'langue' => 'en',
    ]);
    $cycleEn = Cycle::create(['section_id' => $sectionEn->id, 'nom' => 'First Cycle', 'code' => 'FC1']);
    $niveauEn = Niveau::create(['cycle_id' => $cycleEn->id, 'nom' => 'Form 1', 'code' => 'F1']);
    $classeEn = Classe::create(['niveau_id' => $niveauEn->id, 'nom' => 'FORM 1 A', 'code' => 'F1-A', 'capacite' => 50]);

    $eleveEn = Eleve::create([
        'matricule' => '26EN00001',
        'nom' => 'TANYI',
        'prenom' => 'GRACE',
        'sexe' => 'F',
        'date_naissance' => '2015-03-09',
        'lieu_naissance' => 'BAMENDA',
        'nationalite' => 'CAMEROUNAISE',
        'telephone_parent' => '679998877',
        'is_active' => true,
    ]);

    $inscEn = Inscription::create([
        'eleve_id' => $eleveEn->id,
        'classe_id' => $classeEn->id,
        'annee_scolaire_id' => $this->anneeScolaire->id,
        'etablissement_id' => $this->etablissement->id,
        'date_inscription' => '2026-09-02',
        'statut' => 'validee',
    ]);

    $carte = buildCartePayload($inscEn);
    $html = view('cartes.partials._recto', ['c' => $carte])->render();

    expect($carte['langue'])->toBe('en');
    expect($html)
        ->toContain('RÉPUBLIQUE DU CAMEROUN')
        ->toContain('REPUBLIC OF CAMEROON')
        ->toContain('SCHOOL IDENTITY CARD')
        ->toContain('ACADEMIC YEAR 2026/2027')
        ->toContain('Reg. No')
        ->toContain('Name(s)')
        ->toContain('Born on')
        ->toContain('09-03-2015 AT BAMENDA')
        ->toContain('Class')
        ->toContain('Sex');
});

it('aligne correctement le miroir horizontal duplex sur le verso y compris pour une carte orpheline impaire', function () {
    $c1 = buildCartePayload($this->inscription);
    $c2 = array_merge($c1, ['matricule' => 'MAT-DEUX']);
    $c3 = array_merge($c1, ['matricule' => 'MAT-TROIS']);

    $planches = collect([collect([$c1, $c2, $c3])]);
    $html = view('cartes.planche_verso', ['planches' => $planches, 'face' => 'verso'])->render();

    // Extrait toutes les cellules <td class="grid-cell"> dans l'ordre du DOM
    preg_match_all('/<td class="grid-cell">(.*?)<\/td>/s', $html, $cells);
    expect($cells[1])->toHaveCount(4);

    // Ligne 1 : miroir => gauche = MAT-DEUX, droite = 260111417
    expect($cells[1][0])->toContain('MAT-DEUX');
    expect($cells[1][1])->toContain('260111417');

    // Ligne 2 (orpheline impaire) : gauche = VIDE, droite = MAT-TROIS
    expect(trim($cells[1][2]))->toBe('');
    expect($cells[1][3])->toContain('MAT-TROIS');
});

it('permet de téléverser, configurer la portée, masquer et supprimer le cachet et la signature', function () {
    Storage::fake('public');
    actingAs($this->adminUser);

    // Valeurs par défaut de la migration : Cartes ON, États OFF
    $this->etablissement->refresh();
    expect($this->etablissement->afficher_cachet_cartes)->toBeTrue();
    expect($this->etablissement->afficher_signature_cartes)->toBeTrue();
    expect($this->etablissement->afficher_cachet_etats)->toBeFalse();
    expect($this->etablissement->afficher_signature_etats)->toBeFalse();
    expect($this->etablissement->carte_cachet_opacite)->toBe(45);
    expect($this->etablissement->carte_couleur_bandeau)->toBe('#008FD5');
    expect($this->etablissement->carte_couleur_frise)->toBe('#FACC15');

    $pngBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
    $cachetFile = UploadedFile::fake()->createWithContent('cachet.png', $pngBytes);
    $signFile = UploadedFile::fake()->createWithContent('signature.png', $pngBytes);

    $response = post(
        route('administration.eleves.cartes-scolaires.config-etablissement', ['etablissement' => $this->etablissement->id]),
        [
            'cachet_file' => $cachetFile,
            'signature_chef_file' => $signFile,
            'afficher_cachet_cartes' => true,
            'afficher_signature_cartes' => true,
            'afficher_cachet_etats' => false,
            'afficher_signature_etats' => false,
            'carte_cachet_opacite' => 55,
            'carte_couleur_bandeau' => '#1e3a8a',
            'carte_couleur_frise' => '#f59e0b',
        ]
    );

    $response->assertRedirect();
    $response->assertSessionHasNoErrors();

    $this->etablissement->refresh();
    expect($this->etablissement->cachet_path)->toStartWith('/storage/cachets/');
    expect($this->etablissement->signature_chef_path)->toStartWith('/storage/signatures/');
    expect($this->etablissement->carte_cachet_opacite)->toBe(55);
    expect($this->etablissement->carte_couleur_bandeau)->toBe('#1E3A8A');
    expect($this->etablissement->carte_couleur_frise)->toBe('#F59E0B');

    $oldCachetRel = str_replace('/storage/', '', $this->etablissement->cachet_path);
    $oldSignRel = str_replace('/storage/', '', $this->etablissement->signature_chef_path);
    Storage::disk('public')->assertExists($oldCachetRel);
    Storage::disk('public')->assertExists($oldSignRel);

    // Suppression explicite du cachet et de la signature -> nettoyage disque vérifié
    $removeResp = post(
        route('administration.eleves.cartes-scolaires.config-etablissement', ['etablissement' => $this->etablissement->id]),
        [
            'remove_cachet' => true,
            'remove_signature' => true,
            'afficher_cachet_cartes' => false,
            'afficher_signature_cartes' => false,
            'afficher_cachet_etats' => false,
            'afficher_signature_etats' => false,
            'carte_cachet_opacite' => 45,
            'carte_couleur_bandeau' => '#008FD5',
            'carte_couleur_frise' => '#FACC15',
        ]
    );

    $removeResp->assertRedirect();
    $this->etablissement->refresh();
    expect($this->etablissement->cachet_path)->toBeNull();
    expect($this->etablissement->signature_chef_path)->toBeNull();
    Storage::disk('public')->assertMissing($oldCachetRel);
    Storage::disk('public')->assertMissing($oldSignRel);
});

it('rejette les fichiers SVG, couleurs invalides et opacités hors bornes', function () {
    Storage::fake('public');
    actingAs($this->adminUser);

    $svgFile = UploadedFile::fake()->createWithContent(
        'evil.svg',
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
    );

    $response = post(
        route('administration.eleves.cartes-scolaires.config-etablissement', ['etablissement' => $this->etablissement->id]),
        [
            'cachet_file' => $svgFile,
            'afficher_cachet_cartes' => true,
            'afficher_signature_cartes' => true,
            'afficher_cachet_etats' => false,
            'afficher_signature_etats' => false,
            'carte_cachet_opacite' => 5,
            'carte_couleur_bandeau' => 'not-a-hex',
            'carte_couleur_frise' => '#XYZ123',
        ]
    );

    $response->assertSessionHasErrors([
        'cachet_file',
        'carte_cachet_opacite',
        'carte_couleur_bandeau',
        'carte_couleur_frise',
    ]);
});

it('empêche un utilisateur rattaché à un autre campus de modifier la configuration de la carte', function () {
    $otherEtab = Etablissement::create([
        'institution_id' => $this->institution->id,
        'code' => 'CAMPUS-B',
        'nom' => 'École Secondaire B',
        'statut_juridique' => 'Prive_Laic',
        'ordre_enseignement' => 'Secondaire_General',
    ]);

    $perm = Permission::firstOrCreate(['name' => 'cartes_scolaires.generate', 'guard_name' => 'web']);
    $localUser = User::factory()->create(['etablissement_id' => $otherEtab->id]);
    $localUser->givePermissionTo($perm);

    actingAs($localUser);

    $response = post(
        route('administration.eleves.cartes-scolaires.config-etablissement', ['etablissement' => $this->etablissement->id]),
        [
            'afficher_cachet_cartes' => false,
            'afficher_signature_cartes' => false,
            'afficher_cachet_etats' => false,
            'afficher_signature_etats' => false,
            'carte_cachet_opacite' => 45,
            'carte_couleur_bandeau' => '#008FD5',
            'carte_couleur_frise' => '#FACC15',
        ]
    );

    $response->assertStatus(403);
});

it('ne contient plus aucune référence codée en dur à Collège St Abraham dans le module carte scolaire', function () {
    $filesToCheck = [
        app_path('Http/Controllers/Administration/CarteScolaireController.php'),
        resource_path('js/pages/administration/eleves/cartes-scolaires.tsx'),
        resource_path('js/components/eleves/carte-scolaire-preview.tsx'),
        resource_path('js/components/eleves/carte-scolaire-config-dialog.tsx'),
        resource_path('views/cartes/partials/_recto.blade.php'),
        resource_path('views/cartes/partials/_verso.blade.php'),
    ];

    foreach ($filesToCheck as $file) {
        $content = file_get_contents($file);
        expect(stripos((string) $content, 'abraham'))->toBeFalse("Mention interdite trouvée dans {$file}");
    }
});

it('affiche la page publique de vérification QR code avec les dates au format jj-mm-aaaa', function () {
    $response = get(route('cartes-scolaires.verifier', ['matricule' => '260111417']));

    $response->assertStatus(200);
    $response->assertSee('AHOUMPE');
    $response->assertSee('BELDOUCE');
    $response->assertSee('260111417');
    $response->assertSee('16-05-2014');
    $response->assertDontSee('16/05/2014');
    $response->assertSeeText('Carte Valide & Authentique');
});

it('affiche un état non reconnu pour un matricule inexistant lors du contrôle QR code', function () {
    $response = get(route('cartes-scolaires.verifier', ['matricule' => 'INEXISTANT_9999']));

    $response->assertStatus(200);
    $response->assertSee('Carte Non Reconnue');
});

it('affiche le matricule national en priorité sur la carte, l’aperçu et la recherche, et bascule sur l’interne sinon', function () {
    // 1. Cas sans matricule national (ou composé uniquement d'espaces) : repli sur le matricule interne
    $this->eleve->update(['matricule_national' => '   ']);
    $payloadFallback = buildCartePayload($this->inscription->fresh());

    expect($payloadFallback['matricule'])->toBe('260111417')
        ->and($payloadFallback['matricule_interne'])->toBe('260111417')
        ->and($payloadFallback['matricule_national'])->toBeNull()
        ->and($payloadFallback['matricule_size_pt'])->toBe(5.15);

    // 2. Cas avec matricule national renseigné (espaces + slash + grande longueur) : priorité absolue sur Recto/Verso
    $this->eleve->update(['matricule_national' => '  CM-MINESEC/2026-0009988  ']);
    $payloadNational = buildCartePayload($this->inscription->fresh());

    expect($payloadNational['matricule'])->toBe('CM-MINESEC/2026-0009988')
        ->and($payloadNational['matricule_interne'])->toBe('260111417')
        ->and($payloadNational['matricule_national'])->toBe('CM-MINESEC/2026-0009988')
        ->and($payloadNational['matricule_size_pt'])->toBe(4.6);

    $htmlRecto = view('cartes.partials._recto', ['c' => $payloadNational, 'isUnit' => false])->render();
    $htmlVerso = view('cartes.partials._verso', ['c' => $payloadNational, 'isUnit' => false])->render();

    expect($htmlRecto)
        ->toContain('CM-MINESEC/2026-0009988')
        ->toContain('font-size: 4.6pt;')
        ->not->toContain('260111417');

    expect($htmlVerso)
        ->toContain('MAT : CM-MINESEC/2026-0009988')
        ->not->toContain('MAT : 260111417');

    // 3. Index Inertia : exposition de matricule_national et recherche fonctionnelle par matricule national
    $this->withoutVite();
    actingAs($this->adminUser);

    $searchResponse = get(route('administration.eleves.cartes-scolaires', ['search' => '0009988']));
    $searchResponse->assertStatus(200);
    $searchResponse->assertInertia(fn ($page) => $page
        ->component('administration/eleves/cartes-scolaires')
        ->has('inscriptions', 1)
        ->where('inscriptions.0.eleve.matricule', '260111417')
        ->where('inscriptions.0.eleve.matricule_national', 'CM-MINESEC/2026-0009988')
    );

    // 4. Badge unitaire : sanitisation du nom de fichier PDF (slash remplacé par underscore)
    $pdfResponse = get(route('administration.eleves.carte-scolaire-pdf', ['inscription' => $this->inscription->id]));
    $pdfResponse->assertStatus(200);
    expect((string) $pdfResponse->headers->get('content-disposition'))
        ->toContain('Badge_CM-MINESEC_2026-0009988.pdf');
});

it('vérifie une carte via le matricule interne ou national et affiche le national en priorité sur la page QR publique', function () {
    $this->eleve->update(['matricule_national' => 'NAT-2026-778899']);

    // Scan QR standard (URL encodée avec le matricule interne immuable)
    $viaInternal = get(route('cartes-scolaires.verifier', ['matricule' => '260111417']));
    $viaInternal->assertStatus(200);
    $viaInternal->assertSee('MAT: NAT-2026-778899');
    $viaInternal->assertSee('Matricule interne :');
    $viaInternal->assertSee('260111417');

    // Accès direct via le matricule national
    $viaNational = get(route('cartes-scolaires.verifier', ['matricule' => 'NAT-2026-778899']));
    $viaNational->assertStatus(200);
    $viaNational->assertSee('MAT: NAT-2026-778899');
    $viaNational->assertSee('AHOUMPE');
});

it('rejette une planche dépassant le plafond MAX_CARDS_PER_BATCH avec un message français explicite en JSON', function () {
    actingAs($this->adminUser);

    $tooManyIds = array_fill(0, CarteScolaireController::MAX_CARDS_PER_BATCH + 1, $this->inscription->id);

    $response = $this->postJson(route('administration.eleves.cartes-scolaires.imprimer-planche'), [
        'inscription_ids' => $tooManyIds,
        'face' => 'recto',
    ]);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['inscription_ids']);

    $message = (string) ($response->json('errors.inscription_ids.0') ?? '');
    expect($message)
        ->toContain((string) CarteScolaireController::MAX_CARDS_PER_BATCH)
        ->toContain('classe');
});

it('affiche la photo de l’élève sur la page publique de vérification QR même sans lien symbolique public/storage', function () {
    Storage::fake('public');

    $img = imagecreatetruecolor(60, 80);
    $color = imagecolorallocate($img, 0, 143, 213);
    imagefill($img, 0, 0, $color);
    ob_start();
    imagejpeg($img, null, 85);
    $jpegBytes = (string) ob_get_clean();
    unset($img);

    $relativePath = 'photos_eleves/qr_verify_student.jpg';
    Storage::disk('public')->put($relativePath, $jpegBytes);
    $this->eleve->update(['photo_url' => '/storage/'.$relativePath]);

    $response = get(route('cartes-scolaires.verifier', ['matricule' => '260111417']));

    $response->assertStatus(200);
    $response->assertSee('data:image/jpeg;base64,', false);
    $response->assertDontSee('<div class="photo-fallback">PHOTO</div>', false);
});
