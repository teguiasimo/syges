import { QrCode } from 'lucide-react';
import { EleveAvatar } from '@/components/eleves/eleve-avatar';
import { formatDate } from '@/lib/utils';
import type { Eleve, EtablissementRef, Inscription } from '@/types/eleve';

/**
 * Résout le matricule prioritaire affiché sur la carte scolaire et dans la liste :
 * retourne le matricule national (MINESEC/MINEDUB) s'il est renseigné,
 * sinon bascule automatiquement sur le matricule interne SYGES.
 *
 * @param {Pick<Eleve, 'matricule' | 'matricule_national'> | null | undefined} eleve Données matricules de l'élève.
 * @param {string} [fallback='26000001'] Valeur neutre affichée lorsqu'aucun élève n'est sélectionné.
 * @returns {string} Matricule prioritaire nettoyé des espaces superflus.
 */
export function resolveEleveDisplayMatricule(
    eleve?: Pick<Eleve, 'matricule' | 'matricule_national'> | null,
    fallback = '26000001',
): string {
    const national = eleve?.matricule_national?.trim() ?? '';
    if (national !== '') {
        return national;
    }

    const interne = eleve?.matricule?.trim() ?? '';
    return interne !== '' ? interne : fallback;
}

/** Couleur hexadécimale par défaut du bandeau titre (bleu ciel institutionnel). */
export const DEFAULT_CARTE_BANDEAU_COLOR = '#008FD5';

/** Couleur hexadécimale par défaut de la frise décorative en vague (jaune doré). */
export const DEFAULT_CARTE_FRISE_COLOR = '#FACC15';

/** Opacité par défaut (en %, 15 à 90) du cachet officiel en filigrane. */
export const DEFAULT_CARTE_CACHET_OPACITE = 45;

/**
 * Palettes institutionnelles prédéfinies pour la personnalisation optionnelle des cartes scolaires.
 */
export const CARTE_COLOR_PRESETS: ReadonlyArray<{
    id: string;
    label: string;
    bandeau: string;
    frise: string;
}> = [
    {
        id: 'standard',
        label: 'Bleu Ciel & Or (Défaut)',
        bandeau: '#008FD5',
        frise: '#FACC15',
    },
    {
        id: 'marine',
        label: 'Bleu Marine & Or',
        bandeau: '#1E3A8A',
        frise: '#F59E0B',
    },
    {
        id: 'emeraude',
        label: 'Vert Émeraude & Or',
        bandeau: '#047857',
        frise: '#FACC15',
    },
    {
        id: 'bordeaux',
        label: 'Bordeaux & Or',
        bandeau: '#991B1B',
        frise: '#FBBF24',
    },
    {
        id: 'petrole',
        label: 'Bleu Pétrole & Ambre',
        bandeau: '#0F4C5C',
        frise: '#F59E0B',
    },
];

/**
 * Surcharges optionnelles utilisées pour la prévisualisation instantanée dans le modal de configuration
 * avant même l'enregistrement serveur.
 */
export interface CarteConfigOverride {
    cachetUrl?: string | null;
    signatureUrl?: string | null;
    afficherCachetCartes?: boolean;
    afficherSignatureCartes?: boolean;
    cachetOpacite?: number;
    couleurBandeau?: string;
    couleurFrise?: string;
}

/**
 * Propriétés du composant d'aperçu fidèle de carte scolaire CR-80 (86 mm × 53,5 mm).
 */
export interface CarteScolairePreviewProps {
    inscription?: Inscription | null;
    etablissement?: EtablissementRef | null;
    side: 'recto' | 'verso';
    anneeNomFallback?: string;
    overrideConfig?: CarteConfigOverride;
    onClick?: () => void;
    className?: string;
    title?: string;
}

/**
 * Mélange une couleur hexadécimale `#RRGGBB` avec du blanc (même formule exacte que le backend PHP).
 *
 * @param {string} hex Couleur source `#RRGGBB`.
 * @param {number} whiteRatio Proportion de blanc entre 0 et 1 (ex: 0.90 = 90 % blanc).
 * @returns {string} Couleur hexadécimale pastel `#RRGGBB`.
 */
export function mixHexWithWhite(hex: string, whiteRatio = 0.9): string {
    const clean = hex.trim().replace(/^#/, '');
    if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
        return '#FEFCE8';
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);

    const mix = (channel: number) =>
        Math.round(channel * (1 - whiteRatio) + 255 * whiteRatio)
            .toString(16)
            .padStart(2, '0')
            .toUpperCase();

    return `#${mix(r)}${mix(g)}${mix(b)}`;
}

/**
 * Valide un code couleur hexadécimal 6 caractères et applique une valeur de repli si invalide.
 *
 * @param {string | null | undefined} value Code couleur candidat.
 * @param {string} fallback Couleur de repli sécurisée.
 * @returns {string} Code couleur `#RRGGBB` en majuscules.
 */
function normalizeHexColor(
    value: string | null | undefined,
    fallback: string,
): string {
    const trimmed = (value || '').trim().toUpperCase();
    return /^#[0-9A-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

/**
 * Normalise un chemin d'image publique afin qu'il soit exploitable dans `<img src>`.
 * Préserve les URL `blob:`, `data:`, `http(s):` et préfixe les chemins relatifs par `/`.
 *
 * @param {string | null | undefined} path Chemin brut d'image.
 * @returns {string | null} URL prête pour le navigateur ou null.
 */
function resolveAssetUrl(path: string | null | undefined): string | null {
    if (!path || !path.trim()) return null;
    const trimmed = path.trim();
    if (
        trimmed.startsWith('blob:') ||
        trimmed.startsWith('data:') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://') ||
        trimmed.startsWith('/')
    ) {
        return trimmed;
    }
    return `/${trimmed}`;
}

/**
 * Extrait un libellé court en français pour la ligne contact direction (miroir exact de PHP).
 *
 * @param {string} titreChef Titre officiel complet du chef d'établissement.
 * @returns {string} Libellé court alignable dans la grille de la carte.
 */
function extractShortChefLabelFr(titreChef: string): string {
    const clean = titreChef
        .trim()
        .replace(/^(Le|La|L['’])\s+/i, '')
        .trim();
    if (!clean || clean.length > 13) return 'Direction';
    return clean;
}

/**
 * Extrait un libellé court en anglais pour la ligne contact direction (miroir exact de PHP).
 *
 * @param {string} titreChefEn Titre officiel complet en anglais.
 * @returns {string} Libellé court alignable dans la grille de la carte.
 */
function extractShortChefLabelEn(titreChefEn: string): string {
    const clean = titreChefEn
        .trim()
        .replace(/^The\s+/i, '')
        .trim();
    if (!clean || clean.length > 13) return 'Office';
    return clean;
}

/**
 * Convertit une dimension en millimètres (référentiel carte 86 mm de large) en unité `cqw`.
 *
 * @param {number} mm Valeur en millimètres issue de `_styles.blade.php`.
 * @returns {string} Chaîne CSS en `cqw` (Container Query Width).
 */
const mmToCqw = (mm: number): string => `${((mm / 86) * 100).toFixed(4)}cqw`;

/**
 * Convertit une taille de police en points PostScript (1 pt = 0,35278 mm sur 86 mm) en `cqw`.
 *
 * @param {number} pt Taille de police en points issue de `_styles.blade.php`.
 * @returns {string} Chaîne CSS en `cqw`.
 */
const ptToCqw = (pt: number): string =>
    `${(((pt * 0.352778) / 86) * 100).toFixed(4)}cqw`;

/**
 * Convertit une coordonnée verticale en millimètres (référentiel hauteur 53,5 mm) en pourcentage.
 *
 * @param {number} mm Valeur verticale en millimètres.
 * @param {number} totalMm Hauteur totale du conteneur parent (défaut 53,5 mm).
 * @returns {string} Chaîne CSS en `%`.
 */
const mmToPctH = (mm: number, totalMm = 53.5): string =>
    `${((mm / totalMm) * 100).toFixed(4)}%`;

/**
 * Convertit une coordonnée horizontale en millimètres (référentiel largeur 86 mm) en pourcentage.
 *
 * @param {number} mm Valeur horizontale en millimètres.
 * @returns {string} Chaîne CSS en `%`.
 */
const mmToPctW = (mm: number): string => `${((mm / 86) * 100).toFixed(4)}%`;

/**
 * Composant d'aperçu dynamique haute fidélité de la Carte d'Identité Scolaire SYGES.
 *
 * Reproduit géométriquement au millimètre près (via CSS Container Queries `cqw` et ratio exact `86 / 53.5`)
 * les partials Blade PDF `_recto.blade.php` et `_verso.blade.php` générés par DomPDF :
 * - En-tête bilingue officiel (FR / Logo / EN) et nom d'établissement auto-dimensionné.
 * - Bandeau titre coloré avec drapeau camerounais SVG (étoile jaune centrée optiquement).
 * - Année scolaire dynamique placée sous le bandeau.
 * - 6 champs dédiés (1 information par ligne, deux-points alignés, Sexe sur sa propre ligne).
 * - Langue des libellés adaptée automatiquement à la section (`FR` ou `EN`).
 * - Cachet officiel en filigrane (opacité réglable), signature manuscrite et nom dynamique du chef.
 * - Frise décorative en vague SVG et voile pastel doux assorti.
 *
 * @param {CarteScolairePreviewProps} props Données de l'élève, de l'établissement et face active.
 * @returns {JSX.Element} Carte scolaire interactive au ratio ISO CR-80.
 */
export function CarteScolairePreview({
    inscription,
    etablissement,
    side,
    anneeNomFallback = '',
    overrideConfig,
    onClick,
    className = '',
    title = 'Cliquez sur la carte pour basculer Recto / Verso',
}: CarteScolairePreviewProps) {
    const inst = etablissement?.institution;
    const isEn = inscription?.langue_carte === 'en';

    // Couleurs & opacité résolues (priorité aux surcharges live du modal de configuration)
    const couleurBandeau = normalizeHexColor(
        overrideConfig?.couleurBandeau ?? etablissement?.carte_couleur_bandeau,
        DEFAULT_CARTE_BANDEAU_COLOR,
    );
    const couleurFrise = normalizeHexColor(
        overrideConfig?.couleurFrise ?? etablissement?.carte_couleur_frise,
        DEFAULT_CARTE_FRISE_COLOR,
    );
    const couleurFondInfos = mixHexWithWhite(couleurFrise, 0.9);
    const couleurFriseDouce = mixHexWithWhite(couleurFrise, 0.55);

    const rawOpacite =
        overrideConfig?.cachetOpacite ??
        etablissement?.carte_cachet_opacite ??
        DEFAULT_CARTE_CACHET_OPACITE;
    const cachetOpacite =
        Math.max(
            15,
            Math.min(90, Number(rawOpacite) || DEFAULT_CARTE_CACHET_OPACITE),
        ) / 100;

    // Visuels dynamiques du campus
    const logoSrc = resolveAssetUrl(
        etablissement?.logo_url ||
            etablissement?.effective_logo ||
            etablissement?.logo ||
            inst?.logo,
    );
    const filigraneSrc = resolveAssetUrl(
        etablissement?.filigrane_url ||
            etablissement?.effective_filigrane ||
            etablissement?.logo_filigrane ||
            inst?.logo_filigrane ||
            logoSrc,
    );

    const showCachet =
        overrideConfig?.afficherCachetCartes !== undefined
            ? overrideConfig.afficherCachetCartes
            : etablissement?.afficher_cachet_cartes !== undefined
              ? Boolean(etablissement.afficher_cachet_cartes)
              : true;
    const showSignature =
        overrideConfig?.afficherSignatureCartes !== undefined
            ? overrideConfig.afficherSignatureCartes
            : etablissement?.afficher_signature_cartes !== undefined
              ? Boolean(etablissement.afficher_signature_cartes)
              : true;

    const rawCachet =
        overrideConfig && 'cachetUrl' in overrideConfig
            ? overrideConfig.cachetUrl
            : etablissement?.cachet_path;
    const rawSignature =
        overrideConfig && 'signatureUrl' in overrideConfig
            ? overrideConfig.signatureUrl
            : etablissement?.signature_chef_path;

    const cachetSrc = showCachet ? resolveAssetUrl(rawCachet) : null;
    const signatureSrc = showSignature ? resolveAssetUrl(rawSignature) : null;

    // Textes d'identité établissement (en-tête toujours bilingue FR/EN)
    const ministereFr =
        etablissement?.ministere_tutelle ||
        'MINISTÈRE DES ENSEIGNEMENTS SECONDAIRES';
    const ministereEn =
        etablissement?.ministere_tutelle_en ||
        'MINISTRY OF SECONDARY EDUCATION';
    const sousTutelleFr =
        etablissement?.delegation_regionale ||
        inst?.delegation_regionale ||
        inst?.nom ||
        '';
    const sousTutelleEn =
        etablissement?.delegation_regionale_en ||
        inst?.delegation_regionale_en ||
        inst?.nom_en ||
        sousTutelleFr;

    const etabNom =
        isEn && etablissement?.nom_en
            ? etablissement.nom_en
            : etablissement?.nom || 'ÉTABLISSEMENT SCOLAIRE';
    const etabNomSizePt =
        etabNom.length > 48
            ? 4.9
            : etabNom.length > 38
              ? 5.6
              : etabNom.length > 28
                ? 6.2
                : 6.7;

    const titreChefFr = etablissement?.titre_chef || "Le Chef d'Établissement";
    const titreChefEn = etablissement?.titre_chef_en || 'The Principal';
    const directionLabel = isEn
        ? extractShortChefLabelEn(titreChefEn)
        : extractShortChefLabelFr(titreChefFr);
    const nomChef =
        etablissement?.nom_chef_etablissement ||
        (isEn ? titreChefEn : titreChefFr);
    const telDirection =
        etablissement?.telephone_1 || inst?.telephone_1 || '---';

    const bp = (
        etablissement?.boite_postale ||
        inst?.boite_postale ||
        ''
    ).trim();
    const adresseRaw = (
        etablissement?.adresse ||
        inst?.ville ||
        'Cameroun'
    ).trim();
    const adresseComplete =
        bp && bp !== '---' && !adresseRaw.toLowerCase().includes('b.p')
            ? `B.P. ${bp} — ${adresseRaw}`
            : adresseRaw;

    const devise =
        isEn && inst?.devise_en
            ? inst.devise_en
            : etablissement?.devise ||
              inst?.devise ||
              'Discipline - Travail - Succès';

    // Année scolaire dynamique nettoyée de tout doublon d'intitulé
    const anneeBrute =
        inscription?.annee_scolaire?.nom ||
        inscription?.annee_scolaire?.code ||
        anneeNomFallback ||
        '2026-2027';
    const anneeNom = anneeBrute
        .replace(/^(Ann[eé]e\s+Scolaire|Academic\s+Year|School\s+Year)\s*/i, '')
        .trim();

    // Données élève (matricule national prioritaire si renseigné, sinon interne)
    const eleve = inscription?.eleve;
    const matricule = resolveEleveDisplayMatricule(eleve);
    const matriculeSizePt =
        matricule.length > 28 ? 4.1 : matricule.length > 22 ? 4.6 : 5.15;
    const nomComplet = eleve
        ? `${eleve.nom || ''} ${eleve.prenom || ''}`.trim().toUpperCase()
        : isEn
          ? 'STUDENT FULL NAME'
          : "NOM ET PRÉNOM DE L'ÉLÈVE";
    const nomCompletSizePt =
        nomComplet.length > 34 ? 4.7 : nomComplet.length > 27 ? 5.2 : 5.7;

    // Date de naissance obligatoirement au format jj-mm-aaaa via formatDate()
    const dateNaiss = eleve?.date_naissance
        ? formatDate(eleve.date_naissance)
        : '---';
    const lieuNaiss = eleve?.lieu_naissance
        ? eleve.lieu_naissance.trim().toUpperCase()
        : '';
    const naissanceTexte = lieuNaiss
        ? `${dateNaiss}${isEn ? ' AT ' : ' À '}${lieuNaiss}`
        : dateNaiss;
    const naissanceSizePt =
        naissanceTexte.length > 32
            ? 4.6
            : naissanceTexte.length > 25
              ? 5.1
              : 5.5;

    const classeNom = (inscription?.classe?.nom || '---').toUpperCase();
    const sexeRaw = (eleve?.sexe || '').trim().toUpperCase();
    const sexeAffiche = sexeRaw === 'M' || sexeRaw === 'F' ? sexeRaw : '--';
    const contactUrgence = eleve?.telephone_parent || '---';

    // Libellés localisés selon la section (FR / EN)
    const labels = {
        bannerTitle: isEn
            ? 'SCHOOL IDENTITY CARD'
            : "CARTE D'IDENTITÉ SCOLAIRE",
        schoolYear: isEn ? 'ACADEMIC YEAR' : 'ANNÉE SCOLAIRE',
        matricule: isEn ? 'Reg. No' : 'Matricule',
        nom: isEn ? 'Name(s)' : 'Nom(s)',
        naissance: isEn ? 'Born on' : 'Né(e) le',
        classe: isEn ? 'Class' : 'Classe',
        direction: directionLabel,
        sexe: isEn ? 'Sex' : 'Sexe',
        tel: isEn ? 'Tel' : 'Tél',
        emergency: isEn ? 'Parent / Emergency' : 'Urgence Parent',
        qrCaption: isEn ? 'AUTHENTICITY' : 'AUTHENTICITÉ',
        idShort: isEn ? 'ID' : 'MAT',
        notice: isEn
            ? 'This card is strictly personal and mandatory within the school premises. If found, please return it to the School Administration.'
            : "Cette carte est strictement personnelle et obligatoire dans l'enceinte de l'établissement. En cas de perte, prière de la rapporter à la Direction.",
    };

    const serifFont = "Georgia, 'DejaVu Serif', 'Times New Roman', serif";
    const sansFont = "'DejaVu Sans', system-ui, -apple-system, sans-serif";
    const monoFont =
        "'DejaVu Sans Mono', ui-monospace, SFMono-Regular, monospace";

    return (
        <div
            onClick={onClick}
            title={title}
            style={{
                aspectRatio: '86 / 53.5',
                containerType: 'inline-size',
                fontFamily: sansFont,
            }}
            className={`relative w-full overflow-hidden border border-slate-300 bg-white shadow-lg select-none ${
                onClick
                    ? 'cursor-pointer transition-transform duration-200 hover:scale-[1.01]'
                    : ''
            } ${className}`}
        >
            {side === 'recto' ? (
                /* ======================== FACE RECTO ======================== */
                <div className="absolute inset-0 bg-white text-slate-900">
                    {/* 1. En-tête républicain bilingue officiel (FR / Logo central / EN) */}
                    <div
                        className="absolute flex items-center"
                        style={{
                            top: mmToPctH(0.6),
                            left: mmToPctW(1.2),
                            right: mmToPctW(1.2),
                            height: mmToPctH(11.2),
                            zIndex: 3,
                        }}
                    >
                        <div className="w-[39.5%] px-0.5 text-center leading-tight">
                            <div
                                className="font-bold text-slate-900"
                                style={{
                                    fontSize: ptToCqw(3.45),
                                    lineHeight: 1.15,
                                }}
                            >
                                RÉPUBLIQUE DU CAMEROUN
                            </div>
                            <div
                                className="text-slate-700 italic"
                                style={{
                                    fontSize: ptToCqw(2.55),
                                    lineHeight: 1.15,
                                    marginBottom: '0.25cqw',
                                }}
                            >
                                Paix – Travail – Patrie
                            </div>
                            <div
                                className="font-bold text-slate-900 uppercase"
                                style={{
                                    fontSize: ptToCqw(2.85),
                                    lineHeight: 1.12,
                                }}
                            >
                                {ministereFr}
                            </div>
                            {sousTutelleFr && (
                                <div
                                    className="truncate font-bold text-slate-800 uppercase"
                                    style={{
                                        fontSize: ptToCqw(2.65),
                                        lineHeight: 1.12,
                                        marginTop: '0.15cqw',
                                    }}
                                >
                                    {sousTutelleFr}
                                </div>
                            )}
                        </div>

                        <div className="flex h-full w-[21%] items-center justify-center">
                            {logoSrc ? (
                                <img
                                    src={logoSrc}
                                    alt="Logo"
                                    className="object-contain"
                                    style={{
                                        maxWidth: mmToCqw(15.5),
                                        maxHeight: mmToCqw(10.6),
                                    }}
                                />
                            ) : (
                                <div
                                    className="flex items-center justify-center rounded-full border border-slate-300 bg-slate-100 font-bold text-slate-500"
                                    style={{
                                        width: mmToCqw(9),
                                        height: mmToCqw(9),
                                        fontSize: ptToCqw(6),
                                    }}
                                >
                                    ★
                                </div>
                            )}
                        </div>

                        <div className="w-[39.5%] px-0.5 text-center leading-tight">
                            <div
                                className="font-bold text-slate-900"
                                style={{
                                    fontSize: ptToCqw(3.45),
                                    lineHeight: 1.15,
                                }}
                            >
                                REPUBLIC OF CAMEROON
                            </div>
                            <div
                                className="text-slate-700 italic"
                                style={{
                                    fontSize: ptToCqw(2.55),
                                    lineHeight: 1.15,
                                    marginBottom: '0.25cqw',
                                }}
                            >
                                Peace – Work – Fatherland
                            </div>
                            <div
                                className="font-bold text-slate-900 uppercase"
                                style={{
                                    fontSize: ptToCqw(2.85),
                                    lineHeight: 1.12,
                                }}
                            >
                                {ministereEn}
                            </div>
                            {sousTutelleEn && (
                                <div
                                    className="truncate font-bold text-slate-800 uppercase"
                                    style={{
                                        fontSize: ptToCqw(2.65),
                                        lineHeight: 1.12,
                                        marginTop: '0.15cqw',
                                    }}
                                >
                                    {sousTutelleEn}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 2. Nom officiel de l'établissement (taille auto-adaptée) */}
                    <div
                        className="absolute flex items-center justify-center overflow-hidden font-bold whitespace-nowrap text-slate-900 uppercase"
                        style={{
                            top: mmToPctH(11.7),
                            left: mmToPctW(1.5),
                            right: mmToPctW(1.5),
                            height: mmToPctH(3.8),
                            fontSize: ptToCqw(etabNomSizePt),
                            letterSpacing: '0.05cqw',
                            zIndex: 3,
                        }}
                    >
                        {etabNom}
                    </div>

                    {/* 3. Bandeau titre coloré avec drapeau camerounais SVG (étoile jaune centrée optiquement) */}
                    <div
                        className="absolute right-0 left-0"
                        style={{
                            top: mmToPctH(16.0),
                            height: mmToPctH(6.7),
                            backgroundColor: couleurBandeau,
                            borderTop: '1px solid #0f172a',
                            borderBottom: '1px solid #0f172a',
                            zIndex: 4,
                        }}
                    >
                        {/* Drapeau officiel du Cameroun (ratio 3:2) — étoile centrée optiquement (identique au PDF) */}
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 90 60"
                            aria-label="Drapeau du Cameroun"
                            className="absolute block"
                            style={{
                                top: '50%',
                                transform: 'translateY(-50%)',
                                left: mmToPctW(2.2),
                                width: mmToCqw(9.0),
                                height: mmToCqw(5.7),
                                border: '0.5px solid #0f172a',
                            }}
                        >
                            <rect
                                x="0"
                                y="0"
                                width="30"
                                height="60"
                                fill="#007A5E"
                            />
                            <rect
                                x="30"
                                y="0"
                                width="30"
                                height="60"
                                fill="#CE1126"
                            />
                            <rect
                                x="60"
                                y="0"
                                width="30"
                                height="60"
                                fill="#FCD116"
                            />
                            <polygon
                                points="45,21.14 47.2,27.91 54.32,27.91 48.56,32.1 50.76,38.87 45,34.68 39.24,38.87 41.44,32.1 35.68,27.91 42.8,27.91"
                                fill="#FCD116"
                            />
                        </svg>

                        <div
                            className="absolute inset-y-0 flex items-center justify-center font-bold whitespace-nowrap text-white uppercase"
                            style={{
                                left: mmToPctW(12.2),
                                right: mmToPctW(1.6),
                                fontFamily: serifFont,
                                fontSize: ptToCqw(8.1),
                                letterSpacing: '0.12cqw',
                            }}
                        >
                            {labels.bannerTitle}
                        </div>
                    </div>

                    {/* 4. Zone corps (30,7 mm de hauteur) */}
                    <div
                        className="absolute right-0 bottom-0 left-0 overflow-hidden bg-white"
                        style={{ top: mmToPctH(22.8), height: mmToPctH(30.7) }}
                    >
                        {/* Voile pastel doux derrière la zone d'informations */}
                        <div
                            className="absolute right-0 bottom-0"
                            style={{
                                top: mmToPctH(4.1, 30.7),
                                left: mmToPctW(24.4),
                                backgroundColor: couleurFondInfos,
                                borderTopLeftRadius: mmToCqw(1.8),
                                zIndex: 0,
                            }}
                        />

                        {/* Frise décorative en vague SVG au bas du Recto */}
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 860 60"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="absolute bottom-0 left-0 block w-full"
                            style={{ height: mmToPctH(4.8, 30.7), zIndex: 1 }}
                        >
                            <path
                                d="M0,46 C220,42 520,26 860,4 L860,60 L0,60 Z"
                                fill={couleurFriseDouce}
                            />
                            <path
                                d="M0,51 C240,48 530,34 860,12 L860,60 L0,60 Z"
                                fill={couleurFrise}
                            />
                        </svg>

                        {/* Photo d'identité portrait généreuse à gauche */}
                        <div
                            className="absolute flex items-center justify-center overflow-hidden border border-slate-300 bg-slate-100"
                            style={{
                                top: mmToPctH(1.5, 30.7),
                                left: mmToPctW(1.8),
                                width: mmToPctW(21.6),
                                height: mmToPctH(26.2, 30.7),
                                zIndex: 3,
                            }}
                        >
                            <EleveAvatar
                                photoUrl={eleve?.photo_url}
                                alt={nomComplet}
                                imgClassName="w-full h-full object-cover"
                                fallback={
                                    <span
                                        className="font-bold tracking-wider text-slate-400"
                                        style={{ fontSize: ptToCqw(6) }}
                                    >
                                        PHOTO
                                    </span>
                                }
                            />
                        </div>

                        {/* Année scolaire dynamique centrée sous le bandeau */}
                        <div
                            className="absolute flex items-center justify-center font-bold whitespace-nowrap uppercase"
                            style={{
                                top: mmToPctH(0.5, 30.7),
                                left: mmToPctW(24.4),
                                right: mmToPctW(1.4),
                                height: mmToPctH(3.5, 30.7),
                                fontFamily: serifFont,
                                fontSize: ptToCqw(6.1),
                                color: '#162a5c',
                                letterSpacing: '0.1cqw',
                                zIndex: 3,
                            }}
                        >
                            {labels.schoolYear} {anneeNom}
                        </div>

                        {/* Cachet officiel en filigrane (sous les textes pour préserver 100 % de lisibilité) */}
                        {cachetSrc && (
                            <div
                                className="pointer-events-none absolute flex items-center justify-center"
                                style={{
                                    right: mmToPctW(2.0),
                                    bottom: mmToPctH(7.4, 30.7),
                                    width: mmToPctW(16.5),
                                    height: mmToPctH(16.5, 30.7),
                                    opacity: cachetOpacite,
                                    zIndex: 2,
                                }}
                            >
                                <img
                                    src={cachetSrc}
                                    alt="Cachet officiel"
                                    className="max-h-full max-w-full object-contain"
                                />
                            </div>
                        )}

                        {/* 6 champs d'identité : strictement 1 information par ligne */}
                        <div
                            className="absolute"
                            style={{
                                top: mmToPctH(4.5, 30.7),
                                left: mmToPctW(25.2),
                                right: mmToPctW(1.5),
                                zIndex: 3,
                            }}
                        >
                            <table className="w-full table-fixed border-collapse">
                                <tbody>
                                    {[
                                        {
                                            label: labels.matricule,
                                            value: matricule,
                                            style: {
                                                fontFamily: monoFont,
                                                fontSize:
                                                    ptToCqw(matriculeSizePt),
                                                color: '#b91c1c',
                                            },
                                        },
                                        {
                                            label: labels.nom,
                                            value: nomComplet,
                                            style: {
                                                fontFamily: serifFont,
                                                fontSize:
                                                    ptToCqw(nomCompletSizePt),
                                                color: '#162a5c',
                                            },
                                        },
                                        {
                                            label: labels.naissance,
                                            value: naissanceTexte,
                                            style: {
                                                fontSize:
                                                    ptToCqw(naissanceSizePt),
                                                color: '#162a5c',
                                            },
                                        },
                                        {
                                            label: labels.classe,
                                            value: classeNom,
                                            style: {
                                                fontSize: ptToCqw(5.55),
                                                color: '#dc2626',
                                            },
                                        },
                                        {
                                            label: labels.direction,
                                            value: telDirection,
                                            style: {
                                                fontSize: ptToCqw(5.45),
                                                color: '#15803d',
                                            },
                                        },
                                        {
                                            label: labels.sexe,
                                            value: sexeAffiche,
                                            style: {
                                                fontSize: ptToCqw(5.55),
                                                color: '#dc2626',
                                            },
                                        },
                                    ].map((row) => (
                                        <tr key={row.label}>
                                            <td
                                                className="overflow-hidden text-left align-middle whitespace-nowrap text-slate-800"
                                                style={{
                                                    width: mmToCqw(13.5),
                                                    height: mmToCqw(3.2),
                                                    fontSize: ptToCqw(5.2),
                                                    lineHeight: 1.15,
                                                }}
                                            >
                                                {row.label}
                                            </td>
                                            <td
                                                className="text-center align-middle font-bold text-slate-800"
                                                style={{
                                                    width: mmToCqw(2.0),
                                                    height: mmToCqw(3.2),
                                                    fontSize: ptToCqw(5.2),
                                                    lineHeight: 1.15,
                                                }}
                                            >
                                                :
                                            </td>
                                            <td
                                                className="overflow-hidden text-left align-middle font-bold text-ellipsis whitespace-nowrap"
                                                style={{
                                                    height: mmToCqw(3.2),
                                                    lineHeight: 1.15,
                                                    ...row.style,
                                                }}
                                            >
                                                {row.value}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Signature manuscrite du chef d'établissement */}
                        {signatureSrc && (
                            <div
                                className="pointer-events-none absolute flex items-end justify-center"
                                style={{
                                    right: mmToPctW(1.8),
                                    bottom: mmToPctH(7.0, 30.7),
                                    width: mmToPctW(19.5),
                                    height: mmToPctH(7.8, 30.7),
                                    zIndex: 4,
                                }}
                            >
                                <img
                                    src={signatureSrc}
                                    alt="Signature de la direction"
                                    className="max-h-full max-w-full object-contain"
                                />
                            </div>
                        )}

                        {/* Nom dynamique du chef d'établissement juste au-dessus de la frise vague */}
                        <div
                            className="absolute overflow-hidden text-right font-bold text-ellipsis whitespace-nowrap text-slate-900"
                            style={{
                                right: mmToPctW(1.9),
                                bottom: mmToPctH(4.8, 30.7),
                                maxWidth: mmToPctW(34),
                                fontSize: ptToCqw(4.55),
                                zIndex: 5,
                            }}
                        >
                            {nomChef}
                        </div>
                    </div>
                </div>
            ) : (
                /* ======================== FACE VERSO ======================== */
                <div className="absolute inset-0 bg-white text-slate-900">
                    {/* Liseré supérieur assorti à la frise */}
                    <div
                        className="absolute top-0 right-0 left-0"
                        style={{
                            height: mmToPctH(1.6),
                            backgroundColor: couleurFrise,
                            zIndex: 3,
                        }}
                    />

                    {/* En-tête identité & coordonnées */}
                    <div
                        className="absolute flex flex-col justify-center border-b border-slate-300 text-center"
                        style={{
                            top: mmToPctH(2.5),
                            left: mmToPctW(2.5),
                            right: mmToPctW(2.5),
                            height: mmToPctH(10.6),
                            zIndex: 2,
                        }}
                    >
                        <div
                            className="overflow-hidden font-bold text-ellipsis whitespace-nowrap uppercase"
                            style={{
                                fontFamily: serifFont,
                                color: couleurBandeau,
                                fontSize: ptToCqw(etabNomSizePt),
                                lineHeight: 1.15,
                            }}
                        >
                            {etabNom}
                        </div>
                        <div
                            className="overflow-hidden font-bold text-ellipsis whitespace-nowrap text-slate-700"
                            style={{
                                fontSize: ptToCqw(4.7),
                                marginTop: mmToCqw(0.7),
                            }}
                        >
                            {adresseComplete} • {labels.tel} : {telDirection}
                        </div>
                    </div>

                    {/* Filigrane logo discret centré */}
                    {filigraneSrc && (
                        <div
                            className="pointer-events-none absolute flex items-center justify-center"
                            style={{
                                top: mmToPctH(14.5),
                                left: mmToPctW(27),
                                width: mmToPctW(32),
                                height: mmToPctH(29),
                                opacity: 0.1,
                                zIndex: 0,
                            }}
                        >
                            <img
                                src={filigraneSrc}
                                alt=""
                                className="max-h-full max-w-full object-contain"
                            />
                        </div>
                    )}

                    {/* Corps central : consigne + urgence parent à gauche, QR Code à droite */}
                    <div
                        className="absolute flex items-center"
                        style={{
                            top: mmToPctH(14.2),
                            left: mmToPctW(3.0),
                            right: mmToPctW(3.0),
                            height: mmToPctH(30.2),
                            zIndex: 2,
                        }}
                    >
                        <div
                            className="flex w-[66%] flex-col items-start justify-center text-left"
                            style={{
                                paddingRight: mmToCqw(2.8),
                                gap: mmToCqw(1.7),
                            }}
                        >
                            <div
                                className="border border-slate-300 bg-slate-100 font-bold"
                                style={{
                                    color: '#162a5c',
                                    fontSize: ptToCqw(4.8),
                                    padding: `${mmToCqw(0.6)} ${mmToCqw(1.7)}`,
                                    borderRadius: mmToCqw(1.0),
                                }}
                            >
                                {labels.idShort} : {matricule} • {anneeNom}
                            </div>

                            <p
                                className="text-slate-700 italic"
                                style={{
                                    fontSize: ptToCqw(4.75),
                                    lineHeight: 1.38,
                                }}
                            >
                                {labels.notice}
                            </p>

                            <div
                                className="border border-red-200 bg-red-50 font-bold text-red-700"
                                style={{
                                    fontSize: ptToCqw(4.85),
                                    padding: `${mmToCqw(0.7)} ${mmToCqw(1.7)}`,
                                    borderRadius: mmToCqw(1.0),
                                }}
                            >
                                {labels.emergency} : {contactUrgence}
                            </div>
                        </div>

                        <div className="flex w-[34%] flex-col items-center justify-center">
                            <div
                                className="flex items-center justify-center border border-slate-300 bg-white"
                                style={{
                                    width: mmToCqw(21.8),
                                    height: mmToCqw(21.8),
                                    padding: mmToCqw(1.0),
                                }}
                            >
                                <QrCode
                                    className="h-full w-full text-slate-900"
                                    strokeWidth={1.6}
                                />
                            </div>
                            <span
                                className="font-bold text-slate-600 uppercase"
                                style={{
                                    fontSize: ptToCqw(3.6),
                                    letterSpacing: '0.14cqw',
                                    marginTop: mmToCqw(0.9),
                                }}
                            >
                                {labels.qrCaption}
                            </span>
                        </div>
                    </div>

                    {/* Bandeau bas avec la devise de l'établissement */}
                    <div
                        className="absolute right-0 bottom-0 left-0 flex items-center justify-center overflow-hidden font-bold whitespace-nowrap text-white"
                        style={{
                            height: mmToPctH(7.4),
                            backgroundColor: couleurBandeau,
                            borderTop: `${mmToCqw(1.0)} solid ${couleurFrise}`,
                            fontFamily: serifFont,
                            fontSize: ptToCqw(6.4),
                            letterSpacing: '0.18cqw',
                            zIndex: 3,
                        }}
                    >
                        {devise}
                    </div>
                </div>
            )}
        </div>
    );
}
