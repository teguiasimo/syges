<?php

namespace App\Http\Controllers\Administration;

use App\Http\Controllers\Controller;
use App\Models\AnneeScolaire;
use App\Models\Eleve;
use App\Models\Etablissement;
use App\Models\Inscription;
use App\Models\Institution;
use App\Models\Section;
use App\Models\User;
use App\Services\QrCodeService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

/**
 * Contrôleur de gestion, prévisualisation, configuration et génération des Cartes d'Identité Scolaires.
 *
 * Implémente le modèle uniforme multi-établissements SYGES conforme aux normes officielles camerounaises :
 * - Recto : En-tête bilingue officiel (FR/Logo/EN), bandeau titre avec drapeau camerounais SVG (étoile centrée),
 *   année scolaire dynamique sous le bandeau, grande photo portrait, 6 champs lisibles (1 information par ligne),
 *   cachet en filigrane et signature manuscrite configurables, nom du chef d'établissement et frise vague inférieure.
 * - Verso : Coordonnées complètes, logo en filigrane, contact d'urgence parent, QR Code dynamique et devise.
 * - Langue des libellés adaptée automatiquement à la section (FR / EN) avec en-tête toujours bilingue.
 * - Impression par planches A4 portrait de 10 cartes (2 × 5) massicotables avec miroir duplex exact.
 */
class CarteScolaireController extends Controller implements HasMiddleware
{
    /**
     * Nombre maximal de cartes générées dans un même document PDF (20 planches A4 de 10 cartes)
     * afin d'éviter les dépassements mémoire/timeout DomPDF sur les gros établissements.
     */
    public const MAX_CARDS_PER_BATCH = 200;

    /**
     * Définition de la matrice des middlewares d'autorisation pour les Cartes Scolaires.
     *
     * @return array<int, Middleware>
     */
    public static function middleware(): array
    {
        return [
            new Middleware('can:cartes_scolaires.view|eleves.view', only: ['index']),
            new Middleware('can:cartes_scolaires.generate|eleves.manage', only: ['imprimerPlanche', 'imprimerUnitaire']),
            new Middleware(
                'can:etablissements.settings|etablissements.manage|cartes_scolaires.generate|eleves.manage',
                only: ['updateConfigEtablissement']
            ),
        ];
    }

    /**
     * Affiche l'interface de gestion, prévisualisation fidèle et impression des cartes scolaires.
     *
     * @param  Request  $request  Requête HTTP contenant les filtres (établissement, année, classe, photo, recherche).
     * @return InertiaResponse Vue Inertia du module Cartes Scolaires.
     */
    public function index(Request $request): InertiaResponse
    {
        /** @var User|null $user */
        $user = Auth::user();
        $canAccessAll = $user ? $user->canAccessAllEtablissements() : false;
        $effectiveEtabId = $user?->getEffectiveEtablissementId();

        // Année scolaire active ou sélectionnée
        $anneeActive = AnneeScolaire::where('is_current', true)->first() ?? AnneeScolaire::latest()->first();
        $selectedAnneeId = (int) $request->input('annee_scolaire_id', $anneeActive?->id);

        // Récupération des établissements autorisés (inclut une seule fois les visuels cachet/signature & couleurs)
        $etablissementsQuery = Etablissement::with([
            'sections.cycles.niveaux.classes',
            'institution',
        ]);

        if (! $canAccessAll && $effectiveEtabId) {
            $etablissementsQuery->where('id', $effectiveEtabId);
        }

        $etablissements = $etablissementsQuery->get();
        $selectedEtabId = (int) ($request->input('etablissement_id') ?: ($request->session()->get('current_etablissement_id') ?: $etablissements->first()?->id));

        // Sécurité multi-campus : garantit que l'établissement sélectionné appartient bien au périmètre autorisé
        if (! $canAccessAll && $effectiveEtabId && $selectedEtabId !== (int) $effectiveEtabId) {
            $selectedEtabId = (int) $effectiveEtabId;
        }

        // Filtres hiérarchiques
        $classeId = $request->input('classe_id');
        $hasPhoto = $request->input('has_photo'); // 'all', 'with_photo', 'without_photo'
        $search = $request->input('search');

        // Projection SQL légère : évite la sérialisation redondante d'Etablissement/Institution sur chaque élève
        $anneeSelectionnee = AnneeScolaire::find($selectedAnneeId);
        $anneePayload = $anneeSelectionnee ? [
            'id' => $anneeSelectionnee->id,
            'nom' => $anneeSelectionnee->nom,
            'code' => $anneeSelectionnee->code,
        ] : null;

        $inscriptionsQuery = DB::table('inscriptions')
            ->join('eleves', 'eleves.id', '=', 'inscriptions.eleve_id')
            ->join('classes', 'classes.id', '=', 'inscriptions.classe_id')
            ->leftJoin('niveaux', 'niveaux.id', '=', 'classes.niveau_id')
            ->leftJoin('cycles', 'cycles.id', '=', 'niveaux.cycle_id')
            ->leftJoin('sections', 'sections.id', '=', 'cycles.section_id')
            ->select([
                'inscriptions.id',
                'inscriptions.eleve_id',
                'inscriptions.classe_id',
                'inscriptions.etablissement_id',
                'inscriptions.annee_scolaire_id',
                'inscriptions.statut',
                'eleves.matricule',
                'eleves.matricule_national',
                'eleves.nom as eleve_nom',
                'eleves.prenom as eleve_prenom',
                'eleves.sexe as eleve_sexe',
                'eleves.date_naissance as eleve_date_naissance',
                'eleves.lieu_naissance as eleve_lieu_naissance',
                'eleves.telephone_parent as eleve_telephone_parent',
                'eleves.photo_url as eleve_photo_url',
                'classes.nom as classe_nom',
                'classes.code as classe_code',
                'niveaux.id as niveau_id',
                'niveaux.nom as niveau_nom',
                'sections.id as section_id',
                'sections.code as section_code',
                'sections.nom as section_nom',
                'sections.langue as section_langue',
            ])
            ->where('inscriptions.annee_scolaire_id', $selectedAnneeId)
            ->where('inscriptions.statut', 'validee');

        if ($selectedEtabId) {
            $inscriptionsQuery->where('inscriptions.etablissement_id', $selectedEtabId);
        }

        if ($classeId) {
            $inscriptionsQuery->where('inscriptions.classe_id', $classeId);
        }

        if ($hasPhoto === 'with_photo') {
            $inscriptionsQuery->whereNotNull('eleves.photo_url')->where('eleves.photo_url', '!=', '');
        } elseif ($hasPhoto === 'without_photo') {
            $inscriptionsQuery->where(function ($q) {
                $q->whereNull('eleves.photo_url')->orWhere('eleves.photo_url', '');
            });
        }

        if ($search) {
            $like = "%{$search}%";
            $inscriptionsQuery->where(function ($q) use ($like) {
                $q->where('eleves.nom', 'like', $like)
                    ->orWhere('eleves.prenom', 'like', $like)
                    ->orWhere('eleves.matricule', 'like', $like)
                    ->orWhere('eleves.matricule_national', 'like', $like);
            });
        }

        $rawInscriptions = $inscriptionsQuery
            ->orderBy('inscriptions.classe_id')
            ->orderBy('eleves.nom')
            ->orderBy('eleves.prenom')
            ->get();

        $totalInscrits = $rawInscriptions->count();
        $totalAvecPhoto = 0;

        $inscriptions = [];
        foreach ($rawInscriptions as $row) {
            if (! empty($row->eleve_photo_url)) {
                $totalAvecPhoto++;
            }

            $inscriptions[] = [
                'id' => (int) $row->id,
                'eleve_id' => (int) $row->eleve_id,
                'classe_id' => (int) $row->classe_id,
                'etablissement_id' => $row->etablissement_id ? (int) $row->etablissement_id : null,
                'annee_scolaire_id' => (int) $row->annee_scolaire_id,
                'statut' => (string) $row->statut,
                'langue_carte' => self::resolveCardLanguageFromValues(
                    $row->section_langue,
                    $row->section_code,
                    $row->section_nom
                ),
                'eleve' => [
                    'id' => (int) $row->eleve_id,
                    'matricule' => (string) $row->matricule,
                    'matricule_national' => $row->matricule_national !== null && trim((string) $row->matricule_national) !== ''
                        ? trim((string) $row->matricule_national)
                        : null,
                    'nom' => (string) $row->eleve_nom,
                    'prenom' => $row->eleve_prenom,
                    'nom_complet' => trim(((string) $row->eleve_nom).' '.((string) ($row->eleve_prenom ?? ''))),
                    'sexe' => $row->eleve_sexe,
                    'date_naissance' => $row->eleve_date_naissance,
                    'lieu_naissance' => $row->eleve_lieu_naissance,
                    'telephone_parent' => $row->eleve_telephone_parent,
                    'photo_url' => $row->eleve_photo_url,
                ],
                'classe' => [
                    'id' => (int) $row->classe_id,
                    'nom' => (string) $row->classe_nom,
                    'code' => $row->classe_code,
                    'niveau' => $row->niveau_id ? [
                        'id' => (int) $row->niveau_id,
                        'nom' => (string) $row->niveau_nom,
                    ] : null,
                ],
                'annee_scolaire' => $anneePayload,
            ];
        }

        $totalSansPhoto = $totalInscrits - $totalAvecPhoto;

        $canConfigureCard = $user !== null && (
            $user->isSuperAdmin()
            || $user->can('etablissements.settings')
            || $user->can('etablissements.manage')
            || $user->can('cartes_scolaires.generate')
            || $user->can('eleves.manage')
        );

        return Inertia::render('administration/eleves/cartes-scolaires', [
            'inscriptions' => $inscriptions,
            'etablissements' => $etablissements,
            'selectedEtabId' => $selectedEtabId,
            'selectedAnneeId' => $selectedAnneeId,
            'anneesScolaires' => AnneeScolaire::orderByDesc('is_current')->orderByDesc('date_debut')->get(),
            'canConfigureCard' => $canConfigureCard,
            'maxCardsPerBatch' => self::MAX_CARDS_PER_BATCH,
            'stats' => [
                'total_inscrits' => $totalInscrits,
                'total_avec_photo' => $totalAvecPhoto,
                'total_sans_photo' => $totalSansPhoto,
                'taux_couverture_photo' => $totalInscrits > 0 ? round(($totalAvecPhoto / $totalInscrits) * 100, 1) : 0,
            ],
            'filters' => [
                'etablissement_id' => (string) $selectedEtabId,
                'classe_id' => (string) $classeId,
                'has_photo' => $hasPhoto ?: 'all',
                'search' => $search ?: '',
            ],
        ]);
    }

    /**
     * Met à jour rapidement la configuration du cachet en filigrane, de la signature de direction,
     * des interrupteurs de portée (Cartes vs États/Bulletins) et des couleurs de la carte scolaire
     * pour l'établissement ciblé depuis le module Cartes Scolaires.
     *
     * @param  Request  $request  Requête multipart contenant les fichiers et réglages validés.
     * @param  Etablissement  $etablissement  Établissement scolaire à configurer.
     * @return RedirectResponse Redirection avec notification de succès.
     */
    public function updateConfigEtablissement(Request $request, Etablissement $etablissement): RedirectResponse
    {
        /** @var User|null $user */
        $user = Auth::user();
        $canAccessAll = $user ? $user->canAccessAllEtablissements() : false;
        $effectiveEtabId = $user?->getEffectiveEtablissementId();

        if (! $canAccessAll && $effectiveEtabId && (int) $etablissement->id !== (int) $effectiveEtabId) {
            abort(403, "Accès non autorisé : vous ne pouvez pas modifier la configuration d'un autre établissement.");
        }

        // Validation stricte anti-SVG : seuls les formats raster PNG/JPG/JPEG/WEBP (<= 2 Mo) sont acceptés
        $validated = $request->validate([
            'cachet_file' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'signature_chef_file' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'remove_cachet' => ['sometimes', 'boolean'],
            'remove_signature' => ['sometimes', 'boolean'],
            'afficher_cachet_cartes' => ['required', 'boolean'],
            'afficher_signature_cartes' => ['required', 'boolean'],
            'afficher_cachet_etats' => ['required', 'boolean'],
            'afficher_signature_etats' => ['required', 'boolean'],
            'carte_cachet_opacite' => ['required', 'integer', 'min:15', 'max:90'],
            'carte_couleur_bandeau' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'carte_couleur_frise' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ]);

        $updates = [
            'afficher_cachet_cartes' => (bool) $validated['afficher_cachet_cartes'],
            'afficher_signature_cartes' => (bool) $validated['afficher_signature_cartes'],
            'afficher_cachet_etats' => (bool) $validated['afficher_cachet_etats'],
            'afficher_signature_etats' => (bool) $validated['afficher_signature_etats'],
            'carte_cachet_opacite' => (int) $validated['carte_cachet_opacite'],
            'carte_couleur_bandeau' => strtoupper($validated['carte_couleur_bandeau']),
            'carte_couleur_frise' => strtoupper($validated['carte_couleur_frise']),
        ];

        // Gestion du téléversement ou de la suppression du cachet officiel
        if ($request->hasFile('cachet_file')) {
            Etablissement::deleteStoredPublicAsset($etablissement->cachet_path, 'cachets');
            $storedPath = $request->file('cachet_file')->store('cachets', 'public');
            if (is_string($storedPath)) {
                $updates['cachet_path'] = Storage::url($storedPath);
            }
        } elseif ($request->boolean('remove_cachet')) {
            Etablissement::deleteStoredPublicAsset($etablissement->cachet_path, 'cachets');
            $updates['cachet_path'] = null;
        }

        // Gestion du téléversement ou de la suppression de la signature du chef d'établissement
        if ($request->hasFile('signature_chef_file')) {
            Etablissement::deleteStoredPublicAsset($etablissement->signature_chef_path, 'signatures');
            $storedPath = $request->file('signature_chef_file')->store('signatures', 'public');
            if (is_string($storedPath)) {
                $updates['signature_chef_path'] = Storage::url($storedPath);
            }
        } elseif ($request->boolean('remove_signature')) {
            Etablissement::deleteStoredPublicAsset($etablissement->signature_chef_path, 'signatures');
            $updates['signature_chef_path'] = null;
        }

        $etablissement->update($updates);

        return back()->with(
            'success',
            "Configuration de la carte scolaire enregistrée pour « {$etablissement->nom} »."
        );
    }

    /**
     * Génère et diffuse une planche A4 portrait (recto, verso ou recto-verso) de 10 cartes par page (2 × 5).
     *
     * @param  Request  $request  Liste des `inscription_ids` et `face` demandée.
     * @param  QrCodeService  $qrCodeService  Service de génération de QR Code SVG Base64.
     * @return Response Flux PDF DomPDF.
     */
    public function imprimerPlanche(Request $request, QrCodeService $qrCodeService): Response
    {
        $validated = $request->validate(
            [
                'inscription_ids' => ['required', 'array', 'min:1', 'max:'.self::MAX_CARDS_PER_BATCH],
                'inscription_ids.*' => ['integer', 'exists:inscriptions,id'],
                'face' => ['required', 'string', 'in:recto,verso,recto_verso'],
            ],
            [
                'inscription_ids.required' => 'Veuillez sélectionner une classe ou cocher au moins un élève avant de générer une planche PDF.',
                'inscription_ids.min' => 'Veuillez sélectionner au moins un élève avant de générer une planche PDF.',
                'inscription_ids.max' => 'Maximum :max cartes par génération PDF ('.(int) (self::MAX_CARDS_PER_BATCH / 10).' planches A4). Veuillez filtrer par classe ou imprimer par lots.',
            ]
        );

        /** @var User|null $user */
        $user = Auth::user();
        $canAccessAll = $user ? $user->canAccessAllEtablissements() : false;
        $effectiveEtabId = $user?->getEffectiveEtablissementId();

        $inscriptionsQuery = Inscription::with([
            'eleve',
            'classe.niveau.cycle.section',
            'etablissement.institution',
            'anneeScolaire',
        ])->whereIn('id', $validated['inscription_ids']);

        if (! $canAccessAll && $effectiveEtabId) {
            $inscriptionsQuery->where('etablissement_id', $effectiveEtabId);
        }

        $inscriptions = $inscriptionsQuery->get();

        if ($inscriptions->isEmpty()) {
            abort(404, 'Aucune inscription sélectionnée pour la génération des cartes.');
        }

        // Conserve un tri lisible et prédictible par classe puis par nom/prénom
        $inscriptions = $inscriptions->sortBy([
            fn (Inscription $i) => $i->classe?->nom ?? '',
            fn (Inscription $i) => mb_strtoupper($i->eleve?->nom ?? ''),
            fn (Inscription $i) => mb_strtoupper($i->eleve?->prenom ?? ''),
        ])->values();

        // Préparation unifiée des données de chaque carte avec QR Code et images Base64 (mise en cache par campus)
        $campusAssetsCache = [];
        $cartes = $inscriptions->map(
            fn (Inscription $insc) => $this->preparerDonneesCarte($insc, $qrCodeService, $campusAssetsCache)
        );

        // Découpage en planches de 10 cartes par feuille A4 portrait (2 colonnes × 5 lignes)
        $planches = $cartes->chunk(10)->map(fn ($chunk) => $chunk->values());

        $face = (string) $validated['face'];
        $vue = match ($face) {
            'recto' => 'cartes.planche_recto',
            'verso' => 'cartes.planche_verso',
            default => 'cartes.planche_recto_verso',
        };

        $pdf = Pdf::loadView($vue, [
            'planches' => $planches,
            'face' => $face,
        ])
            ->setPaper('a4', 'portrait')
            ->setOption('isHtml5ParserEnabled', true)
            ->setOption('isRemoteEnabled', false);

        $filename = "Cartes_Scolaires_{$face}_".date('Ymd_His').'.pdf';

        return $pdf->stream($filename);
    }

    /**
     * Génère et diffuse le badge unitaire recto-verso au format standard ISO CR-80 (86 mm × 53,5 mm).
     *
     * @param  Inscription  $inscription  Inscription de l'élève concerné.
     * @param  QrCodeService  $qrCodeService  Service de génération de QR Code SVG Base64.
     * @return Response Flux PDF DomPDF (page 1 : Recto, page 2 : Verso).
     */
    public function imprimerUnitaire(Inscription $inscription, QrCodeService $qrCodeService): Response
    {
        /** @var User|null $user */
        $user = Auth::user();
        $canAccessAll = $user ? $user->canAccessAllEtablissements() : false;
        $effectiveEtabId = $user?->getEffectiveEtablissementId();
        if (! $canAccessAll && $effectiveEtabId && (int) $inscription->etablissement_id !== (int) $effectiveEtabId) {
            abort(403, 'Accès non autorisé : cet élève appartient à un autre établissement.');
        }

        $inscription->load([
            'eleve',
            'classe.niveau.cycle.section',
            'etablissement.institution',
            'anneeScolaire',
        ]);

        $campusAssetsCache = [];
        $carte = $this->preparerDonneesCarte($inscription, $qrCodeService, $campusAssetsCache);

        // Format CR-80 exact en points PostScript (86 mm = 243.78 pt, 53.5 mm = 151.65 pt)
        $customPaper = [0, 0, 243.78, 151.65];

        $pdf = Pdf::loadView('cartes.badge_unitaire', compact('carte'))
            ->setPaper($customPaper, 'portrait')
            ->setOption('isHtml5ParserEnabled', true)
            ->setOption('isRemoteEnabled', false);

        // Sanitise le nom du fichier PDF (un matricule national peut contenir '/' ou des espaces)
        $safeMatricule = trim((string) preg_replace('/[^A-Za-z0-9._-]+/', '_', (string) $carte['matricule']), '_');
        if ($safeMatricule === '') {
            $safeMatricule = (string) $carte['matricule_interne'];
        }

        return $pdf->stream("Badge_{$safeMatricule}.pdf");
    }

    /**
     * Prépare et normalise l'ensemble des données d'une carte scolaire avec encodage Base64 sécurisé
     * et mise en cache des visuels partagés par établissement pour accélérer l'impression en masse.
     *
     * @param  Inscription  $inscription  Inscription de l'élève avec relations préchargées.
     * @param  QrCodeService  $qrCodeService  Service de génération du QR Code.
     * @param  array<int, array<string, mixed>>  $campusAssetsCache  Cache mémoire par identifiant d'établissement.
     * @return array<string, mixed> Tableau normalisé consommé par les partials Blade `_recto` et `_verso`.
     */
    protected function preparerDonneesCarte(
        Inscription $inscription,
        QrCodeService $qrCodeService,
        array &$campusAssetsCache = []
    ): array {
        $eleve = $inscription->eleve;
        $etab = $inscription->etablissement;
        $inst = $etab?->institution;
        $section = $inscription->classe?->niveau?->cycle?->section;

        $langue = self::resolveCardLanguage($section);
        $isEn = $langue === 'en';

        // Résolution et mise en cache des visuels communs du campus (logo, filigrane, cachet, signature, SVG)
        $etabId = (int) ($etab?->id ?? 0);
        if (! isset($campusAssetsCache[$etabId])) {
            $logoBase64 = $etab?->getEffectiveLogoBase64();
            $logoUrl = $etab?->logo_url ?: ($etab?->effective_logo ?: ($etab?->logo ?: $inst?->logo));
            if (! $logoBase64 && ! empty($logoUrl)) {
                $logoBase64 = Institution::resolveImageBase64($logoUrl);
            }
            if (! $logoBase64) {
                $logoBase64 = Institution::resolveImageBase64('/logo.png');
            }

            $filigraneBase64 = $etab?->getEffectiveFiligraneBase64() ?: $logoBase64;
            $couleurBandeau = $etab ? $etab->getEffectiveCarteCouleurBandeau() : Etablissement::DEFAULT_CARTE_COULEUR_BANDEAU;
            $couleurFrise = $etab ? $etab->getEffectiveCarteCouleurFrise() : Etablissement::DEFAULT_CARTE_COULEUR_FRISE;
            $cachetOpacitePct = $etab ? $etab->getEffectiveCarteCachetOpacite() : Etablissement::DEFAULT_CARTE_CACHET_OPACITE;

            $afficherCachet = $etab ? (bool) ($etab->afficher_cachet_cartes ?? true) : false;
            $afficherSignature = $etab ? (bool) ($etab->afficher_signature_cartes ?? true) : false;

            $campusAssetsCache[$etabId] = [
                'logo_url' => $logoUrl,
                'logo_base64' => $logoBase64,
                'filigrane_base64' => $filigraneBase64,
                'cachet_base64' => $afficherCachet ? $etab?->getEffectiveCachetBase64() : null,
                'signature_base64' => $afficherSignature ? $etab?->getEffectiveSignatureBase64() : null,
                'cachet_opacite' => round($cachetOpacitePct / 100, 2),
                'couleur_bandeau' => $couleurBandeau,
                'couleur_frise' => $couleurFrise,
                'couleur_fond_infos' => self::mixHexWithWhite($couleurFrise, 0.90),
                'flag_svg_base64' => self::buildCameroonFlagSvgBase64(),
                'frieze_svg_base64' => self::buildBottomFriezeSvgBase64($couleurFrise),
            ];
        }

        $assets = $campusAssetsCache[$etabId];

        // URL publique de vérification et QR Code vectoriel Base64
        $verificationUrl = route('cartes-scolaires.verifier', ['matricule' => $eleve->matricule]);
        $qrCodeBase64 = $qrCodeService->generateBase64Svg($verificationUrl, 130);

        // Nettoyage de l'année scolaire pour éviter tout doublon d'intitulé
        $anneeNomBrut = $inscription->anneeScolaire?->nom ?? ($inscription->anneeScolaire?->code ?? '');
        $anneeNom = trim((string) preg_replace('/^(Ann[eé]e\s+Scolaire|Academic\s+Year|School\s+Year)\s*/iu', '', $anneeNomBrut));

        // Photo d'identité de l'élève en Base64 sécurisé
        $photoBase64 = ! empty($eleve->photo_url)
            ? Institution::resolveImageBase64($eleve->photo_url)
            : null;

        // Noms normalisés et tailles de police auto-adaptées pour éviter les débordements sur CR-80
        $etabNomAffiche = $isEn && ! empty($etab?->nom_en) ? $etab->nom_en : ($etab?->nom ?? 'ÉTABLISSEMENT SCOLAIRE');
        $etabNomLen = mb_strlen($etabNomAffiche, 'UTF-8');
        $etabNomSizePt = $etabNomLen > 48 ? 4.9 : ($etabNomLen > 38 ? 5.6 : ($etabNomLen > 28 ? 6.2 : 6.7));

        $nomComplet = trim(mb_strtoupper((string) $eleve->nom, 'UTF-8').' '.mb_strtoupper((string) ($eleve->prenom ?? ''), 'UTF-8'));
        $nomCompletLen = mb_strlen($nomComplet, 'UTF-8');
        $nomCompletSizePt = $nomCompletLen > 34 ? 4.7 : ($nomCompletLen > 27 ? 5.2 : 5.7);

        // Date de naissance obligatoire au format francophone jj-mm-aaaa (d-m-Y) + lieu
        $dateNaiss = $eleve->date_naissance ? $eleve->date_naissance->format('d-m-Y') : '---';
        $lieuNaiss = ! empty($eleve->lieu_naissance) ? mb_strtoupper(trim($eleve->lieu_naissance), 'UTF-8') : '';
        $naissanceTexte = $lieuNaiss !== ''
            ? $dateNaiss.($isEn ? ' AT ' : ' À ').$lieuNaiss
            : $dateNaiss;
        $naissanceLen = mb_strlen($naissanceTexte, 'UTF-8');
        $naissanceSizePt = $naissanceLen > 32 ? 4.6 : ($naissanceLen > 25 ? 5.1 : 5.5);

        // Titre court dynamique pour la ligne téléphone direction (ex: Principal, Proviseur, Directeur)
        $titreChefFr = $etab?->titre_chef ?: "Le Chef d'Établissement";
        $titreChefEn = $etab?->titre_chef_en ?: 'The Principal';
        $directionLabel = $isEn
            ? self::extractShortChefLabelEn($titreChefEn)
            : self::extractShortChefLabelFr($titreChefFr);

        // Délégations / tutelle institutionnelle (sous-titre bilingue de l'en-tête)
        $ministereFr = $etab?->ministere_tutelle ?: 'MINISTÈRE DES ENSEIGNEMENTS SECONDAIRES';
        $ministereEn = $etab?->ministere_tutelle_en ?: 'MINISTRY OF SECONDARY EDUCATION';
        $sousTutelleFr = $etab?->delegation_regionale ?: ($inst?->delegation_regionale ?: ($inst?->nom ?: ''));
        $sousTutelleEn = $etab?->delegation_regionale_en ?: ($inst?->delegation_regionale_en ?: ($inst?->nom_en ?: $sousTutelleFr));

        // Adresse et boîte postale propres (sans redondance "B.P: ---")
        $bp = trim((string) ($etab?->boite_postale ?: ($inst?->boite_postale ?: '')));
        $adresse = trim((string) ($etab?->adresse ?: ($inst?->ville ?: 'Cameroun')));
        $adresseComplete = ($bp !== '' && $bp !== '---' && ! str_contains(mb_strtolower($adresse), 'b.p'))
            ? "B.P. {$bp} — {$adresse}"
            : $adresse;

        $devise = $isEn && ! empty($inst?->devise_en)
            ? $inst->devise_en
            : ($etab?->devise ?: ($inst?->devise ?: 'Discipline - Travail - Succès'));

        $sexeRaw = strtoupper(trim((string) ($eleve->sexe ?? '')));
        $sexeAffiche = in_array($sexeRaw, ['M', 'F'], true) ? $sexeRaw : '--';

        // Résolution du matricule prioritaire : national si renseigné, sinon interne (avec auto-sizing CR-80)
        $matriculeInterne = trim((string) $eleve->matricule);
        $matriculeNational = trim((string) ($eleve->matricule_national ?? ''));
        $matriculeAffiche = $eleve->getEffectiveMatricule();
        $matriculeLen = mb_strlen($matriculeAffiche, 'UTF-8');
        $matriculeSizePt = $matriculeLen > 28 ? 4.1 : ($matriculeLen > 22 ? 4.6 : 5.15);

        return [
            'inscription_id' => $inscription->id,
            'langue' => $langue,
            'matricule' => $matriculeAffiche,
            'matricule_interne' => $matriculeInterne,
            'matricule_national' => $matriculeNational !== '' ? $matriculeNational : null,
            'matricule_size_pt' => $matriculeSizePt,
            'nom_complet' => $nomComplet,
            'nom_complet_size_pt' => $nomCompletSizePt,
            'date_naissance' => $dateNaiss,
            'lieu_naissance' => $lieuNaiss ?: '---',
            'naissance_texte' => $naissanceTexte,
            'naissance_size_pt' => $naissanceSizePt,
            'sexe' => $sexeAffiche,
            'classe_nom' => mb_strtoupper((string) ($inscription->classe?->nom ?? '---'), 'UTF-8'),
            'photo_url' => $eleve->photo_url,
            'photo_base64' => $photoBase64,
            'annee_nom' => $anneeNom,
            'telephone_direction' => $etab?->telephone_1 ?: ($inst?->telephone_1 ?: '---'),
            'etablissement_nom' => $etabNomAffiche,
            'etablissement_nom_size_pt' => $etabNomSizePt,
            'adresse' => $adresseComplete,
            'devise' => $devise,
            'ministere_fr' => $ministereFr,
            'ministere_en' => $ministereEn,
            'sous_tutelle_fr' => $sousTutelleFr,
            'sous_tutelle_en' => $sousTutelleEn,
            'delegation_departementale_fr' => $etab?->delegation_departementale ?: ($inst?->delegation_departementale ?: ''),
            'delegation_departementale_en' => $etab?->delegation_departementale_en ?: ($inst?->delegation_departementale_en ?: ''),
            'nom_chef' => $etab?->nom_chef_etablissement ?: ($isEn ? $titreChefEn : $titreChefFr),
            'titre_chef' => $isEn ? $titreChefEn : $titreChefFr,
            'contact_urgence' => $eleve->telephone_parent ?: '---',
            'qr_code' => $qrCodeBase64,
            'labels' => [
                'banner_title' => $isEn ? 'SCHOOL IDENTITY CARD' : "CARTE D'IDENTITÉ SCOLAIRE",
                'school_year' => $isEn ? 'ACADEMIC YEAR' : 'ANNÉE SCOLAIRE',
                'matricule' => $isEn ? 'Reg. No' : 'Matricule',
                'nom' => $isEn ? 'Name(s)' : 'Nom(s)',
                'naissance' => $isEn ? 'Born on' : 'Né(e) le',
                'classe' => $isEn ? 'Class' : 'Classe',
                'direction' => $directionLabel,
                'sexe' => $isEn ? 'Sex' : 'Sexe',
                'photo_placeholder' => 'PHOTO',
                'tel' => $isEn ? 'Tel' : 'Tél',
                'emergency' => $isEn ? 'Parent / Emergency' : 'Urgence Parent',
                'qr_caption' => $isEn ? 'AUTHENTICITY' : 'AUTHENTICITÉ',
                'notice' => $isEn
                    ? 'This card is strictly personal and mandatory within the school premises. If found, please return it to the School Administration.'
                    : "Cette carte est strictement personnelle et obligatoire dans l'enceinte de l'établissement. En cas de perte, prière de la rapporter à la Direction.",
                'id_short' => $isEn ? 'ID' : 'MAT',
            ],
            // Visuels Base64 & thème
            'logo_url' => $assets['logo_url'],
            'logo_base64' => $assets['logo_base64'],
            'filigrane_base64' => $assets['filigrane_base64'],
            'cachet_base64' => $assets['cachet_base64'],
            'signature_base64' => $assets['signature_base64'],
            'cachet_opacite' => $assets['cachet_opacite'],
            'couleur_bandeau' => $assets['couleur_bandeau'],
            'couleur_frise' => $assets['couleur_frise'],
            'couleur_fond_infos' => $assets['couleur_fond_infos'],
            'flag_svg_base64' => $assets['flag_svg_base64'],
            'frieze_svg_base64' => $assets['frieze_svg_base64'],
        ];
    }

    /**
     * Détermine la langue des libellés de la carte (`fr` ou `en`) à partir du modèle Section.
     *
     * @param  Section|null  $section  Section pédagogique de l'élève.
     * @return string Code langue `'fr'` ou `'en'`.
     */
    public static function resolveCardLanguage(?Section $section): string
    {
        if (! $section) {
            return 'fr';
        }

        return self::resolveCardLanguageFromValues($section->langue, $section->code, $section->nom);
    }

    /**
     * Détermine la langue des libellés de la carte (`fr` ou `en`) depuis les attributs bruts SQL d'une section.
     *
     * @param  string|null  $langue  Colonne `sections.langue`.
     * @param  string|null  $code  Colonne `sections.code`.
     * @param  string|null  $nom  Colonne `sections.nom`.
     * @return string Code langue `'fr'` ou `'en'`.
     */
    public static function resolveCardLanguageFromValues(?string $langue, ?string $code, ?string $nom): string
    {
        $langLower = strtolower(trim((string) $langue));
        if ($langLower === 'en' || str_starts_with($langLower, 'en_')) {
            return 'en';
        }
        if ($langLower === 'fr' || str_starts_with($langLower, 'fr_')) {
            return 'fr';
        }

        $codeUpper = strtoupper(trim((string) $code));
        if ($codeUpper === 'EN' || str_starts_with($codeUpper, 'EN-') || str_starts_with($codeUpper, 'ANG')) {
            return 'en';
        }

        $nomLower = mb_strtolower(trim((string) $nom), 'UTF-8');
        if (str_contains($nomLower, 'anglophon') || str_contains($nomLower, 'english')) {
            return 'en';
        }

        return 'fr';
    }

    /**
     * Extrait un libellé court en français pour la ligne contact direction (ex: `Principal`, `Directeur`).
     *
     * @param  string  $titreChef  Titre officiel complet du chef d'établissement.
     * @return string Libellé court alignable dans la grille de la carte.
     */
    protected static function extractShortChefLabelFr(string $titreChef): string
    {
        $clean = trim((string) preg_replace("/^(Le|La|L['’])\s+/iu", '', trim($titreChef)));
        if ($clean === '' || mb_strlen($clean, 'UTF-8') > 13) {
            return 'Direction';
        }

        return $clean;
    }

    /**
     * Extrait un libellé court en anglais pour la ligne contact direction (ex: `Principal`, `Director`).
     *
     * @param  string  $titreChefEn  Titre officiel complet en anglais.
     * @return string Libellé court alignable dans la grille de la carte.
     */
    protected static function extractShortChefLabelEn(string $titreChefEn): string
    {
        $clean = trim((string) preg_replace('/^The\s+/i', '', trim($titreChefEn)));
        if ($clean === '' || mb_strlen($clean, 'UTF-8') > 13) {
            return 'Office';
        }

        return $clean;
    }

    /**
     * Mélange une couleur hexadécimale `#RRGGBB` avec du blanc pour obtenir un voile de fond pastel doux.
     *
     * @param  string  $hex  Couleur source (`#RRGGBB`).
     * @param  float  $whiteRatio  Proportion de blanc entre 0.0 et 1.0 (ex: 0.90 = 90 % blanc).
     * @return string Couleur hexadécimale pastel `#RRGGBB`.
     */
    protected static function mixHexWithWhite(string $hex, float $whiteRatio = 0.90): string
    {
        $clean = ltrim(trim($hex), '#');
        if (strlen($clean) !== 6 || ! ctype_xdigit($clean)) {
            return '#FEFCE8';
        }

        $r = hexdec(substr($clean, 0, 2));
        $g = hexdec(substr($clean, 2, 2));
        $b = hexdec(substr($clean, 4, 2));

        $mixR = (int) round($r * (1 - $whiteRatio) + 255 * $whiteRatio);
        $mixG = (int) round($g * (1 - $whiteRatio) + 255 * $whiteRatio);
        $mixB = (int) round($b * (1 - $whiteRatio) + 255 * $whiteRatio);

        return sprintf('#%02X%02X%02X', $mixR, $mixG, $mixB);
    }

    /**
     * Génère le drapeau officiel du Cameroun en SVG Data URI Base64 (ratio 3:2)
     * avec l'étoile jaune à 5 branches centrée optiquement (marges haute et basse strictement égales).
     *
     * @return string Data URI `data:image/svg+xml;base64,...`.
     */
    public static function buildCameroonFlagSvgBase64(): string
    {
        // Étoile 5 branches (cx=45, cy=30.94, R=9.8, r=3.74) : sommet à y=21.14, base à y=38.87 => centrage optique parfait sur H=60
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60" viewBox="0 0 90 60">'
            .'<rect x="0" y="0" width="30" height="60" fill="#007A5E"/>'
            .'<rect x="30" y="0" width="30" height="60" fill="#CE1126"/>'
            .'<rect x="60" y="0" width="30" height="60" fill="#FCD116"/>'
            .'<polygon points="45,21.14 47.2,27.91 54.32,27.91 48.56,32.1 50.76,38.87 45,34.68 39.24,38.87 41.44,32.1 35.68,27.91 42.8,27.91" fill="#FCD116"/>'
            .'</svg>';

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }

    /**
     * Génère la frise décorative en vague du bas de la carte en SVG Data URI Base64.
     *
     * @param  string  $hexColor  Couleur hexadécimale validée `#RRGGBB` de la frise.
     * @return string Data URI `data:image/svg+xml;base64,...`.
     */
    public static function buildBottomFriezeSvgBase64(string $hexColor): string
    {
        $safeColor = preg_match('/^#[0-9A-Fa-f]{6}$/', $hexColor) === 1
            ? strtoupper($hexColor)
            : Etablissement::DEFAULT_CARTE_COULEUR_FRISE;

        $softColor = self::mixHexWithWhite($safeColor, 0.55);

        $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="860" height="60" viewBox="0 0 860 60" preserveAspectRatio="none">'
            .'<path d="M0,46 C220,42 520,26 860,4 L860,60 L0,60 Z" fill="'.$softColor.'"/>'
            .'<path d="M0,51 C240,48 530,34 860,12 L860,60 L0,60 Z" fill="'.$safeColor.'"/>'
            .'</svg>';

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }

    /**
     * Page publique de contrôle d'authenticité accessible lors du scan du QR Code par smartphone.
     *
     * Accepte le matricule interne (encodé par défaut dans le QR Code car unique et immuable)
     * ainsi que le matricule national en recherche de secours.
     *
     * @param  string  $matricule  Matricule interne ou national de l'élève à contrôler.
     * @param  Request  $request  Requête HTTP entrante.
     * @return View Vue Blade publique de vérification.
     */
    public function verifier(string $matricule, Request $request): View
    {
        $needle = trim($matricule);

        // Priorité à la correspondance exacte sur le matricule interne unique, puis repli sur le matricule national
        $eleve = Eleve::where('matricule', $needle)->first()
            ?? ($needle !== '' ? Eleve::where('matricule_national', $needle)->first() : null);

        if (! $eleve) {
            return view('cartes.verification_publique', [
                'valide' => false,
                'message' => "Aucun élève correspondant au matricule « {$matricule} » n'a été trouvé dans le système officiel SYGES.",
                'eleve' => null,
            ]);
        }

        // Récupération de la dernière inscription active
        $inscription = Inscription::with(['classe', 'etablissement.institution', 'anneeScolaire'])
            ->where('eleve_id', $eleve->id)
            ->where('statut', 'validee')
            ->latest('annee_scolaire_id')
            ->first();

        return view('cartes.verification_publique', [
            'valide' => (bool) $inscription,
            'message' => $inscription
                ? 'Carte scolaire valide. Élève régulièrement inscrit(e).'
                : "Alerte : L'élève est enregistré mais n'a pas d'inscription active pour l'année scolaire en cours.",
            'eleve' => $eleve,
            'inscription' => $inscription,
        ]);
    }
}
