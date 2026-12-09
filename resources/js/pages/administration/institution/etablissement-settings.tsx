import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Clock,
    DollarSign,
    FileText,
    GraduationCap,
    Lock,
    Palette,
    PenTool,
    RotateCcw,
    Save,
    Scale,
    ShieldAlert,
    ShieldCheck,
    Sliders,
    Stamp,
    Trash2,
    UploadCloud,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
    CARTE_COLOR_PRESETS,
    DEFAULT_CARTE_BANDEAU_COLOR,
    DEFAULT_CARTE_CACHET_OPACITE,
    DEFAULT_CARTE_FRISE_COLOR,
} from '@/components/eleves/carte-scolaire-preview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

/**
 * Interface représentant les données complètes d'un Établissement scolaire.
 */
interface EtablissementData {
    id: number;
    institution_id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    statut_juridique: 'Public' | 'Prive_Laic' | 'Prive_Confessionnel';
    ordre_enseignement:
        | 'Maternelle'
        | 'Primaire'
        | 'Secondaire_General'
        | 'Secondaire_Technique'
        | 'Polyvalent';
    decret_creation?: string | null;
    nom_chef_etablissement?: string | null;
    titre_chef?: string | null;
    titre_chef_en?: string | null;
    titre_responsable_classe?: string | null;
    titre_responsable_classe_en?: string | null;
    email?: string | null;
    telephone_1?: string | null;
    telephone_2?: string | null;
    adresse?: string | null;
    logo?: string | null;
    logo_filigrane?: string | null;
    cachet_path?: string | null;
    signature_chef_path?: string | null;
    afficher_cachet_cartes?: boolean;
    afficher_signature_cartes?: boolean;
    afficher_cachet_etats?: boolean;
    afficher_signature_etats?: boolean;
    carte_cachet_opacite?: number;
    carte_couleur_bandeau?: string | null;
    carte_couleur_frise?: string | null;
    mode_bulletin_defaut: 'sans_competences' | 'avec_competences';
    type_calcul_trimestre: 'arithmetique' | 'pondere';
    seuil_classement_actif?: boolean;
    mode_seuil_classement?: 'pourcentage' | 'valeur_fixe';
    seuil_classement_valeur?: number;
    absence_non_justifiee_zero?: boolean;
    seuil_absences_decheance_mentions: number;
    verrou_solvabilite_actif: boolean;
    effective_logo?: string | null;
    effective_filigrane?: string | null;
    institution?: {
        id: number;
        nom: string;
        code: string;
        logo?: string | null;
        logo_filigrane?: string | null;
    } | null;
}

/**
 * Propriétés transmises à la page de configuration de l'établissement.
 */
interface EtablissementSettingsProps {
    etablissement: EtablissementData;
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}

/**
 * Page dédiée de configuration et de paramétrage des règles de l'établissement scolaire (Option B).
 *
 * Permet de définir :
 * 1. Le format de bulletin par défaut (Standard sans compétences par défaut / APC avec compétences).
 * 2. Le type de calcul des moyennes trimestrielles (arithmétique ou pondéré).
 * 3. Les règles disciplinaires (seuil d'absences pour déchéance des mentions).
 * 4. Les contraintes financières (verrou de solvabilité et bonus paiement anticipé).
 * 5. L'identité et les coordonnées administratives du campus.
 *
 * @param {EtablissementSettingsProps} props Données de l'établissement et messages flash.
 * @returns {JSX.Element}
 */
export default function EtablissementSettings({
    etablissement,
    flash,
}: EtablissementSettingsProps) {
    // Référence de déduplication pour éviter les doubles déclenchements de toast
    const lastToastRef = React.useRef<string | null>(null);

    // Onglet actif
    const [activeTab, setActiveTab] = useState<string>('pedagogie');

    // Gestion des toasts de notification en haut à droite (fond vert pour le succès)
    useEffect(() => {
        if (flash?.success && lastToastRef.current !== flash.success) {
            lastToastRef.current = flash.success;
            toast.success(flash.success, {
                id: 'etablissement-settings-success',
                style: {
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: '1px solid #059669',
                },
            });
        }
        if (flash?.error && lastToastRef.current !== flash.error) {
            lastToastRef.current = flash.error;
            toast.error(flash.error, {
                id: 'etablissement-settings-error',
            });
        }
    }, [flash]);

    // Initialisation du formulaire Inertia avec toutes les options paramétrables (incluant logo propre au campus)
    const { data, setData, post, processing, errors, isDirty } = useForm<{
        code: string;
        nom: string;
        nom_en: string;
        statut_juridique: string;
        ordre_enseignement: string;
        decret_creation: string;
        nom_chef_etablissement: string;
        titre_chef: string;
        titre_chef_en: string;
        titre_responsable_classe: string;
        titre_responsable_classe_en: string;
        email: string;
        telephone_1: string;
        telephone_2: string;
        adresse: string;
        logo: string;
        logo_file: File | null;
        logo_filigrane: string;
        logo_filigrane_file: File | null;
        cachet_path: string;
        cachet_file: File | null;
        signature_chef_path: string;
        signature_chef_file: File | null;
        afficher_cachet_cartes: boolean;
        afficher_signature_cartes: boolean;
        afficher_cachet_etats: boolean;
        afficher_signature_etats: boolean;
        carte_cachet_opacite: number;
        carte_couleur_bandeau: string;
        carte_couleur_frise: string;
        _method: string;
        mode_bulletin_defaut: 'sans_competences' | 'avec_competences';
        type_calcul_trimestre: 'arithmetique' | 'pondere';
        seuil_classement_actif: boolean;
        mode_seuil_classement: 'pourcentage' | 'valeur_fixe';
        seuil_classement_valeur: number;
        absence_non_justifiee_zero: boolean;
        seuil_absences_decheance_mentions: number;
        verrou_solvabilite_actif: boolean;
    }>({
        // Identité & Coordonnées
        code: etablissement.code || '',
        nom: etablissement.nom || '',
        nom_en: etablissement.nom_en || '',
        statut_juridique:
            etablissement.statut_juridique || 'Prive_Confessionnel',
        ordre_enseignement:
            etablissement.ordre_enseignement || 'Secondaire_General',
        decret_creation: etablissement.decret_creation || '',
        nom_chef_etablissement: etablissement.nom_chef_etablissement || '',
        titre_chef: etablissement.titre_chef || '',
        titre_chef_en: etablissement.titre_chef_en || '',
        titre_responsable_classe: etablissement.titre_responsable_classe || '',
        titre_responsable_classe_en:
            etablissement.titre_responsable_classe_en || '',
        email: etablissement.email || '',
        telephone_1: etablissement.telephone_1 || '',
        telephone_2: etablissement.telephone_2 || '',
        adresse: etablissement.adresse || '',
        logo: etablissement.logo || '',
        logo_file: null,
        logo_filigrane: etablissement.logo_filigrane || '',
        logo_filigrane_file: null,
        cachet_path: etablissement.cachet_path || '',
        cachet_file: null,
        signature_chef_path: etablissement.signature_chef_path || '',
        signature_chef_file: null,
        afficher_cachet_cartes: etablissement.afficher_cachet_cartes ?? true,
        afficher_signature_cartes:
            etablissement.afficher_signature_cartes ?? true,
        afficher_cachet_etats: etablissement.afficher_cachet_etats ?? false,
        afficher_signature_etats:
            etablissement.afficher_signature_etats ?? false,
        carte_cachet_opacite:
            etablissement.carte_cachet_opacite ?? DEFAULT_CARTE_CACHET_OPACITE,
        carte_couleur_bandeau:
            etablissement.carte_couleur_bandeau || DEFAULT_CARTE_BANDEAU_COLOR,
        carte_couleur_frise:
            etablissement.carte_couleur_frise || DEFAULT_CARTE_FRISE_COLOR,
        _method: 'put',

        // Pédagogie & Format des Bulletins (Module 10)
        mode_bulletin_defaut:
            etablissement.mode_bulletin_defaut || 'avec_competences',
        type_calcul_trimestre:
            etablissement.type_calcul_trimestre || 'arithmetique',
        seuil_classement_actif:
            etablissement.seuil_classement_actif !== undefined
                ? Boolean(etablissement.seuil_classement_actif)
                : true,
        mode_seuil_classement:
            etablissement.mode_seuil_classement || 'pourcentage',
        seuil_classement_valeur: etablissement.seuil_classement_valeur ?? 60,
        absence_non_justifiee_zero:
            etablissement.absence_non_justifiee_zero !== undefined
                ? Boolean(etablissement.absence_non_justifiee_zero)
                : true,

        // Discipline & Assiduité (Module 12 - Seuil MINESEC Cameroun par défaut : 40h)
        seuil_absences_decheance_mentions:
            etablissement.seuil_absences_decheance_mentions ?? 40,

        // Finances & Solvabilité (Module 11)
        verrou_solvabilite_actif: Boolean(
            etablissement.verrou_solvabilite_actif,
        ),
    });

    // Prévisualisation des visuels (logo, filigrane, cachet officiel, signature) et références des inputs fichier
    const [logoPreview, setLogoPreview] = useState<string | null>(
        etablissement.logo || null,
    );
    const [filigranePreview, setFiligranePreview] = useState<string | null>(
        etablissement.logo_filigrane || null,
    );
    const [cachetPreview, setCachetPreview] = useState<string | null>(
        etablissement.cachet_path || null,
    );
    const [signaturePreview, setSignaturePreview] = useState<string | null>(
        etablissement.signature_chef_path || null,
    );
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const filigraneInputRef = React.useRef<HTMLInputElement | null>(null);
    const cachetInputRef = React.useRef<HTMLInputElement | null>(null);
    const signatureInputRef = React.useRef<HTMLInputElement | null>(null);

    /**
     * Valide la taille d'une image (<= 2 Mo) et son format (raster strict pour cachet/signature),
     * puis met à jour le champ et son aperçu local.
     *
     * @param {React.ChangeEvent<HTMLInputElement>} e Événement de sélection de fichier.
     * @param {'logo_file' | 'logo_filigrane_file' | 'cachet_file' | 'signature_chef_file'} field Champ fichier Inertia cible.
     * @param {React.Dispatch<React.SetStateAction<string | null>>} setPreview Mutateur d'aperçu.
     */
    const handleImageFileChange = (
        e: React.ChangeEvent<HTMLInputElement>,
        field:
            | 'logo_file'
            | 'logo_filigrane_file'
            | 'cachet_file'
            | 'signature_chef_file',
        setPreview: React.Dispatch<React.SetStateAction<string | null>>,
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (field === 'cachet_file' || field === 'signature_chef_file') {
            const allowedRaster = [
                'image/png',
                'image/jpeg',
                'image/jpg',
                'image/webp',
            ];
            if (!allowedRaster.includes(file.type)) {
                toast.error(
                    'Format invalide. Utilisez PNG (recommandé sans fond), JPG ou WEBP.',
                    {
                        position: 'top-right',
                    },
                );
                e.target.value = '';
                return;
            }
        }
        if (file.size > 2 * 1024 * 1024) {
            toast.error(
                'Le fichier est trop volumineux. Taille maximale : 2 Mo.',
                {
                    position: 'top-right',
                },
            );
            e.target.value = '';
            return;
        }
        setData(field, file);
        setPreview(URL.createObjectURL(file));
    };

    /**
     * Supprime un visuel du campus (logo, filigrane, cachet officiel ou signature).
     *
     * @param {'logo' | 'logo_filigrane' | 'cachet_path' | 'signature_chef_path'} pathField Champ chemin texte.
     * @param {'logo_file' | 'logo_filigrane_file' | 'cachet_file' | 'signature_chef_file'} fileField Champ fichier multipart.
     * @param {React.Dispatch<React.SetStateAction<string | null>>} setPreview Mutateur d'aperçu.
     * @param {React.RefObject<HTMLInputElement | null>} inputRef Référence vers l'input fichier.
     */
    const handleRemoveImage = (
        pathField:
            | 'logo'
            | 'logo_filigrane'
            | 'cachet_path'
            | 'signature_chef_path',
        fileField:
            | 'logo_file'
            | 'logo_filigrane_file'
            | 'cachet_file'
            | 'signature_chef_file',
        setPreview: React.Dispatch<React.SetStateAction<string | null>>,
        inputRef: React.RefObject<HTMLInputElement | null>,
    ) => {
        setData(pathField, '');
        setData(fileField, null);
        setPreview(null);
        if (inputRef.current) {
            inputRef.current.value = '';
        }
    };

    /**
     * Soumet les modifications pour enregistrement avec support multipart.
     *
     * @param {React.FormEvent} e Événement de soumission.
     */
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/administration/etablissements/${etablissement.id}/settings`, {
            preserveScroll: true,
            forceFormData: true,
        });
    };

    return (
        <>
            <Head title={`Paramètres & Règles - ${etablissement.nom}`} />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête avec navigation de retour et boutons d'action */}
                <div className="border-border/70 flex min-w-0 flex-col gap-4 border-b pb-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-1.5">
                        <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                            <Link
                                href="/administration/institution"
                                className="hover:text-foreground inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium transition-colors"
                            >
                                <ArrowLeft className="size-3.5 shrink-0" />
                                <span>Retour à l'arborescence</span>
                            </Link>
                            <span>/</span>
                            <span className="text-foreground max-w-full truncate font-semibold">
                                {etablissement.nom}
                            </span>
                        </div>

                        <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                            <div
                                className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-slate-50 p-1 shadow-xs"
                                title={
                                    logoPreview
                                        ? 'Logo propre à cet établissement'
                                        : "Logo hérité de l'institution (repli automatique)"
                                }
                            >
                                {logoPreview ||
                                etablissement.effective_logo ||
                                etablissement.institution?.logo ? (
                                    <img
                                        src={
                                            logoPreview ||
                                            etablissement.effective_logo ||
                                            etablissement.institution?.logo ||
                                            ''
                                        }
                                        alt={`Logo ${etablissement.nom}`}
                                        className="max-h-full max-w-full object-contain"
                                    />
                                ) : (
                                    <Building2 className="size-6 text-indigo-600" />
                                )}
                                {logoPreview && (
                                    <span
                                        title="Logo propre à l'établissement"
                                        className="ring-background absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2"
                                    />
                                )}
                            </div>

                            <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-foreground flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
                                        <Sliders className="size-6 text-indigo-600" />
                                        Configuration & Règles de Gestion
                                    </h1>
                                    <Badge
                                        variant="outline"
                                        className="border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs text-indigo-700"
                                    >
                                        {etablissement.code}
                                    </Badge>
                                    {logoPreview ? (
                                        <Badge
                                            variant="outline"
                                            className="border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-medium text-emerald-700"
                                        >
                                            Logo propre
                                        </Badge>
                                    ) : etablissement.institution?.logo ? (
                                        <Badge
                                            variant="outline"
                                            className="text-muted-foreground bg-muted/40 border-border/60 px-1.5 py-0 text-[10px] font-normal"
                                            title="En l'absence de logo propre, le logo de l'institution faîtière s'applique automatiquement"
                                        >
                                            Logo faîtier (repli)
                                        </Badge>
                                    ) : null}
                                </div>
                                <p className="text-muted-foreground text-xs sm:text-sm">
                                    Ajustez les formats de bulletins scolaires,
                                    règles de calcul, seuils disciplinaires et
                                    verrous financiers de ce campus.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Actions de sauvegarde adaptées mobile */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        <Button
                            type="button"
                            variant="outline"
                            asChild
                            className="h-9 cursor-pointer text-xs"
                        >
                            <Link href="/administration/institution">
                                Annuler
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSubmit}
                            disabled={processing || !isDirty}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 cursor-pointer gap-2 text-xs shadow-sm"
                        >
                            <Save className="size-4 shrink-0" />
                            <span>
                                {processing
                                    ? 'Enregistrement...'
                                    : 'Enregistrer les paramètres'}
                            </span>
                        </Button>
                    </div>
                </div>

                {/* Formulaire complet articulé par onglets responsive (1 col mobile, 2 cols sm/md, 4 cols xl) */}
                <form onSubmit={handleSubmit} className="min-w-0 space-y-6">
                    <Tabs
                        value={activeTab}
                        onValueChange={setActiveTab}
                        className="w-full min-w-0"
                    >
                        <TabsList className="bg-muted/60 grid h-auto w-full grid-cols-1 gap-1 rounded-xl p-1 sm:grid-cols-2 xl:grid-cols-4">
                            <TabsTrigger
                                value="pedagogie"
                                className="min-w-0 gap-2 py-2 text-xs font-semibold"
                            >
                                <FileText className="size-4 shrink-0 text-emerald-600" />
                                <span className="truncate">
                                    Bulletins & Notes
                                </span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="discipline"
                                className="min-w-0 gap-2 py-2 text-xs font-semibold"
                            >
                                <ShieldAlert className="size-4 shrink-0 text-amber-600" />
                                <span className="truncate">
                                    Discipline & Assiduité
                                </span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="finances"
                                className="min-w-0 gap-2 py-2 text-xs font-semibold"
                            >
                                <DollarSign className="size-4 shrink-0 text-blue-600" />
                                <span className="truncate">
                                    Caisse & Solvabilité
                                </span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="identite"
                                className="min-w-0 gap-2 py-2 text-xs font-semibold"
                            >
                                <Building2 className="size-4 shrink-0 text-teal-600" />
                                <span className="truncate">
                                    Identité du Campus
                                </span>
                            </TabsTrigger>
                        </TabsList>

                        {/* =========================================================================
                         * ONGLET 1 : PÉDAGOGIE & BULLETINS (MODULE 10)
                         * ========================================================================= */}
                        <TabsContent
                            value="pedagogie"
                            className="space-y-6 pt-4"
                        >
                            <Card className="border-border/80 shadow-xs">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                                            <GraduationCap className="size-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base sm:text-lg">
                                                Format Officiel des Bulletins
                                                Scolaires
                                            </CardTitle>
                                            <CardDescription className="text-xs sm:text-sm">
                                                Choisissez le gabarit de mise en
                                                page par défaut appliqué lors de
                                                la génération des bulletins PDF.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        {/* Option 1 : Avec compétences (APC - Recommandé MINESEC) */}
                                        <div
                                            onClick={() =>
                                                setData(
                                                    'mode_bulletin_defaut',
                                                    'avec_competences',
                                                )
                                            }
                                            className={`relative cursor-pointer rounded-xl border-2 p-4 transition-all ${
                                                data.mode_bulletin_defaut ===
                                                'avec_competences'
                                                    ? 'border-emerald-600 bg-emerald-50/40 shadow-xs'
                                                    : 'border-border/70 hover:border-border bg-card'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-foreground text-sm font-bold">
                                                            Approche Par
                                                            Compétences (APC)
                                                        </span>
                                                        <Badge className="bg-emerald-600 px-1.5 py-0 text-[10px] font-medium text-white">
                                                            Recommandé (Norme
                                                            MINESEC)
                                                        </Badge>
                                                    </div>
                                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                                        Modèle officiel
                                                        camerounais avec
                                                        compétences évaluées par
                                                        matière, cotes
                                                        d'acquisition APC
                                                        (Expert, Acquis, En
                                                        cours, Non acquis),
                                                        sous-totaux par bloc
                                                        pédagogique et profil
                                                        disciplinaire complet.
                                                    </p>
                                                </div>
                                                <div
                                                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                                                        data.mode_bulletin_defaut ===
                                                        'avec_competences'
                                                            ? 'border-emerald-600 bg-emerald-600 text-white'
                                                            : 'border-muted-foreground/40'
                                                    }`}
                                                >
                                                    {data.mode_bulletin_defaut ===
                                                        'avec_competences' && (
                                                        <CheckCircle2 className="size-3.5" />
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Option 2 : Standard sans compétences (Modèle classique) */}
                                        <div
                                            onClick={() =>
                                                setData(
                                                    'mode_bulletin_defaut',
                                                    'sans_competences',
                                                )
                                            }
                                            className={`relative cursor-pointer rounded-xl border-2 p-4 transition-all ${
                                                data.mode_bulletin_defaut ===
                                                'sans_competences'
                                                    ? 'border-slate-600 bg-slate-50/40 shadow-xs'
                                                    : 'border-border/70 hover:border-border bg-card'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-foreground text-sm font-bold">
                                                            Standard sans
                                                            compétences
                                                        </span>
                                                    </div>
                                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                                        Modèle classique
                                                        condensé. Présente les
                                                        matières groupées,
                                                        coefficients, notes
                                                        séquentielles sur 20,
                                                        totaux, moyennes
                                                        trimestrielles, rangs et
                                                        appréciations générales
                                                        sans libellé de
                                                        compétence.
                                                    </p>
                                                </div>
                                                <div
                                                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                                                        data.mode_bulletin_defaut ===
                                                        'sans_competences'
                                                            ? 'border-slate-600 bg-slate-600 text-white'
                                                            : 'border-muted-foreground/40'
                                                    }`}
                                                >
                                                    {data.mode_bulletin_defaut ===
                                                        'sans_competences' && (
                                                        <CheckCircle2 className="size-3.5" />
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    {errors.mode_bulletin_defaut && (
                                        <p className="text-xs font-medium text-rose-500">
                                            {errors.mode_bulletin_defaut}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="border-border/80 shadow-xs">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                                            <Sliders className="size-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base sm:text-lg">
                                                Règle de Calcul des Moyennes
                                                Trimestrielles
                                            </CardTitle>
                                            <CardDescription className="text-xs sm:text-sm">
                                                Détermine comment les notes des
                                                différentes séquences sont
                                                consolidées pour chaque
                                                trimestre.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div
                                            onClick={() =>
                                                setData(
                                                    'type_calcul_trimestre',
                                                    'arithmetique',
                                                )
                                            }
                                            className={`cursor-pointer rounded-xl border-2 p-4 transition-all ${
                                                data.type_calcul_trimestre ===
                                                'arithmetique'
                                                    ? 'border-blue-600 bg-blue-50/40 shadow-xs'
                                                    : 'border-border/70 hover:border-border bg-card'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <span className="text-foreground text-sm font-bold">
                                                        Moyenne Arithmétique
                                                        Simple
                                                    </span>
                                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                                        Chaque séquence a le
                                                        même poids. La note du
                                                        trimestre est la moyenne
                                                        directe : (Séquence 1 +
                                                        Séquence 2) ÷ 2.
                                                    </p>
                                                </div>
                                                <div
                                                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                                                        data.type_calcul_trimestre ===
                                                        'arithmetique'
                                                            ? 'border-blue-600 bg-blue-600 text-white'
                                                            : 'border-muted-foreground/40'
                                                    }`}
                                                >
                                                    {data.type_calcul_trimestre ===
                                                        'arithmetique' && (
                                                        <CheckCircle2 className="size-3.5" />
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div
                                            onClick={() =>
                                                setData(
                                                    'type_calcul_trimestre',
                                                    'pondere',
                                                )
                                            }
                                            className={`cursor-pointer rounded-xl border-2 p-4 transition-all ${
                                                data.type_calcul_trimestre ===
                                                'pondere'
                                                    ? 'border-blue-600 bg-blue-50/40 shadow-xs'
                                                    : 'border-border/70 hover:border-border bg-card'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <span className="text-foreground text-sm font-bold">
                                                        Moyenne Pondérée par
                                                        Pourcentage
                                                    </span>
                                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                                        Permet d'appliquer des
                                                        coefficients distincts
                                                        selon la séquence (ex:
                                                        40% pour l'évaluation
                                                        formative, 60% pour la
                                                        synthèse trimestrielle).
                                                    </p>
                                                </div>
                                                <div
                                                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                                                        data.type_calcul_trimestre ===
                                                        'pondere'
                                                            ? 'border-blue-600 bg-blue-600 text-white'
                                                            : 'border-muted-foreground/40'
                                                    }`}
                                                >
                                                    {data.type_calcul_trimestre ===
                                                        'pondere' && (
                                                        <CheckCircle2 className="size-3.5" />
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    {errors.type_calcul_trimestre && (
                                        <p className="text-xs font-medium text-rose-500">
                                            {errors.type_calcul_trimestre}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Règle de Quota Minimal de Coefficients pour le Classement (MINESEC / Gesco) */}
                            <Card className="border-border/80 shadow-xs">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                                            <Scale className="size-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base sm:text-lg">
                                                Éligibilité au Classement &
                                                Quota de Coefficients
                                            </CardTitle>
                                            <CardDescription className="text-xs sm:text-sm">
                                                Empêche qu'un élève absent ayant
                                                composé dans un nombre marginal
                                                de matières ne soit
                                                artificiellement classé 1er.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-5">
                                    <div
                                        onClick={() =>
                                            setData(
                                                'seuil_classement_actif',
                                                !data.seuil_classement_actif,
                                            )
                                        }
                                        className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 p-4 transition-all ${
                                            data.seuil_classement_actif
                                                ? 'border-indigo-600 bg-indigo-50/40'
                                                : 'border-border/70 hover:border-border bg-card'
                                        }`}
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-foreground text-sm font-bold">
                                                    Activer le seuil minimal de
                                                    classement
                                                </span>
                                                {data.seuil_classement_actif ? (
                                                    <Badge className="bg-indigo-600 text-[10px] text-white">
                                                        Actif
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[10px]"
                                                    >
                                                        Désactivé (Tous classés)
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Si activé, les élèves n'ayant
                                                pas atteint le volume minimal de
                                                coefficients requis porteront la
                                                mention{' '}
                                                <strong>NC (Non Classé)</strong>{' '}
                                                sans décaler le rang des élèves
                                                assidus.
                                            </p>
                                        </div>
                                        <div
                                            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                                                data.seuil_classement_actif
                                                    ? 'bg-indigo-600'
                                                    : 'bg-muted-foreground/30'
                                            }`}
                                        >
                                            <div
                                                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                                                    data.seuil_classement_actif
                                                        ? 'left-5.5'
                                                        : 'left-0.5'
                                                }`}
                                            />
                                        </div>
                                    </div>

                                    {data.seuil_classement_actif && (
                                        <div className="border-border/60 space-y-4 border-t pt-2">
                                            <div className="space-y-2">
                                                <Label className="text-foreground text-xs font-semibold">
                                                    Mode de définition du seuil
                                                    réglementaire
                                                </Label>
                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                    <div
                                                        onClick={() =>
                                                            setData(
                                                                'mode_seuil_classement',
                                                                'pourcentage',
                                                            )
                                                        }
                                                        className={`cursor-pointer rounded-lg border-2 p-3 transition-all ${
                                                            data.mode_seuil_classement ===
                                                            'pourcentage'
                                                                ? 'border-indigo-600 bg-indigo-50/30'
                                                                : 'border-border/60 hover:border-border bg-card'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-foreground text-xs font-bold">
                                                                Pourcentage de
                                                                la classe
                                                                (Recommandé)
                                                            </span>
                                                            {data.mode_seuil_classement ===
                                                                'pourcentage' && (
                                                                <CheckCircle2 className="size-4 shrink-0 text-indigo-600" />
                                                            )}
                                                        </div>
                                                        <p className="text-muted-foreground mt-1 text-[11px]">
                                                            S'adapte
                                                            dynamiquement à
                                                            chaque classe (ex:
                                                            60% des coefficients
                                                            totaux).
                                                        </p>
                                                    </div>

                                                    <div
                                                        onClick={() =>
                                                            setData(
                                                                'mode_seuil_classement',
                                                                'valeur_fixe',
                                                            )
                                                        }
                                                        className={`cursor-pointer rounded-lg border-2 p-3 transition-all ${
                                                            data.mode_seuil_classement ===
                                                            'valeur_fixe'
                                                                ? 'border-indigo-600 bg-indigo-50/30'
                                                                : 'border-border/60 hover:border-border bg-card'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-foreground text-xs font-bold">
                                                                Nombre fixe de
                                                                coefficients
                                                            </span>
                                                            {data.mode_seuil_classement ===
                                                                'valeur_fixe' && (
                                                                <CheckCircle2 className="size-4 shrink-0 text-indigo-600" />
                                                            )}
                                                        </div>
                                                        <p className="text-muted-foreground mt-1 text-[11px]">
                                                            Impose un plancher
                                                            absolu uniforme (ex:
                                                            au moins 15
                                                            coefficients
                                                            évalués).
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="max-w-xs space-y-2">
                                                <Label
                                                    htmlFor="seuil_valeur"
                                                    className="text-foreground text-xs font-semibold"
                                                >
                                                    {data.mode_seuil_classement ===
                                                    'pourcentage'
                                                        ? 'Pourcentage minimal requis (%)'
                                                        : 'Nombre minimal de coefficients requis'}
                                                </Label>
                                                <div className="flex items-center gap-3">
                                                    <Input
                                                        id="seuil_valeur"
                                                        type="number"
                                                        min={1}
                                                        max={
                                                            data.mode_seuil_classement ===
                                                            'pourcentage'
                                                                ? 100
                                                                : 50
                                                        }
                                                        step={1}
                                                        value={
                                                            data.seuil_classement_valeur
                                                        }
                                                        onChange={(e) =>
                                                            setData(
                                                                'seuil_classement_valeur',
                                                                parseFloat(
                                                                    e.target
                                                                        .value,
                                                                ) || 0,
                                                            )
                                                        }
                                                        className="w-28 text-center font-mono text-base font-bold"
                                                    />
                                                    <span className="text-muted-foreground text-xs font-medium">
                                                        {data.mode_seuil_classement ===
                                                        'pourcentage'
                                                            ? '% des coefficients de la classe'
                                                            : 'coefficients'}
                                                    </span>
                                                </div>
                                                {errors.seuil_classement_valeur && (
                                                    <p className="text-xs font-medium text-rose-500">
                                                        {
                                                            errors.seuil_classement_valeur
                                                        }
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-900">
                                                <div className="flex items-center gap-1.5 text-xs font-bold">
                                                    <Scale className="size-3.5 text-indigo-600" />
                                                    Règle appliquée lors du
                                                    tirage des bulletins :
                                                </div>
                                                <p className="leading-relaxed">
                                                    Tout élève cumulant moins
                                                    que ce quota (par exemple
                                                    moins de{' '}
                                                    {
                                                        data.seuil_classement_valeur
                                                    }
                                                    {data.mode_seuil_classement ===
                                                    'pourcentage'
                                                        ? '%'
                                                        : ' coefficients'}
                                                    ) verra son bulletin généré
                                                    avec sa moyenne et ses notes
                                                    réelles, mais aura un rang
                                                    général marqué{' '}
                                                    <strong>« NC »</strong>. Il
                                                    ne sera pas compté dans le
                                                    palmarès des meilleurs
                                                    élèves.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Carte 4 : Règle de notation des absences non justifiées aux évaluations */}
                            <Card className="border-border/70 shadow-sm">
                                <CardHeader className="pb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
                                            <ShieldAlert className="size-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base sm:text-lg">
                                                Absences Non Justifiées aux
                                                Évaluations
                                            </CardTitle>
                                            <CardDescription className="text-xs sm:text-sm">
                                                Définit si une absence sans
                                                justificatif (Abs. Non Just.) à
                                                un devoir compte comme 0/20 ou
                                                est neutralisée dans les
                                                moyennes.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div
                                        role="switch"
                                        aria-checked={
                                            data.absence_non_justifiee_zero
                                        }
                                        tabIndex={0}
                                        onClick={() =>
                                            setData(
                                                'absence_non_justifiee_zero',
                                                !data.absence_non_justifiee_zero,
                                            )
                                        }
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === ' ' ||
                                                e.key === 'Enter'
                                            ) {
                                                e.preventDefault();
                                                setData(
                                                    'absence_non_justifiee_zero',
                                                    !data.absence_non_justifiee_zero,
                                                );
                                            }
                                        }}
                                        className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 p-4 transition-all ${
                                            data.absence_non_justifiee_zero
                                                ? 'border-rose-500 bg-rose-50/40'
                                                : 'border-border/70 hover:border-border bg-card'
                                        }`}
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-foreground text-sm font-bold">
                                                    Compter les absences non
                                                    justifiées comme 0/20
                                                </span>
                                                {data.absence_non_justifiee_zero ? (
                                                    <Badge className="bg-rose-600 text-[10px] text-white">
                                                        Actif (Vaut 0/20)
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[10px]"
                                                    >
                                                        Désactivé (Neutralisée)
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Les{' '}
                                                <strong>
                                                    absences justifiées (Abs.J)
                                                </strong>{' '}
                                                et le statut{' '}
                                                <strong>
                                                    Non Évalué (NE)
                                                </strong>{' '}
                                                restent toujours neutralisés,
                                                quelle que soit cette option.
                                            </p>
                                        </div>
                                        <div
                                            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                                                data.absence_non_justifiee_zero
                                                    ? 'bg-rose-600'
                                                    : 'bg-muted-foreground/30'
                                            }`}
                                        >
                                            <div
                                                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                                                    data.absence_non_justifiee_zero
                                                        ? 'left-5.5'
                                                        : 'left-0.5'
                                                }`}
                                            />
                                        </div>
                                    </div>

                                    {data.absence_non_justifiee_zero ? (
                                        <div className="space-y-1.5 rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-950">
                                            <div className="flex items-center gap-1.5 text-xs font-bold">
                                                <ShieldAlert className="size-3.5 text-rose-600" />
                                                Règle active : pénalité 0/20 sur
                                                absence non justifiée
                                            </div>
                                            <p className="leading-relaxed">
                                                Chaque évaluation marquée{' '}
                                                <strong>Abs. Non Just.</strong>{' '}
                                                est comptabilisée comme{' '}
                                                <strong>0,00/20</strong> dans la
                                                moyenne de la matière et dans la
                                                moyenne générale (coefficient
                                                conservé). Le bulletin affiche{' '}
                                                <strong>Abs.NJ (0)</strong> afin
                                                d'informer clairement les
                                                parents.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
                                            <div className="flex items-center gap-1.5 text-xs font-bold">
                                                <CheckCircle2 className="size-3.5 text-amber-600" />
                                                Règle active : neutralisation
                                                sans 0/20
                                            </div>
                                            <p className="leading-relaxed">
                                                Une évaluation marquée{' '}
                                                <strong>Abs. Non Just.</strong>{' '}
                                                est exclue du calcul (seules les
                                                évaluations composées comptent).
                                                Si l'élève manque trop de
                                                matières, le seuil de
                                                coefficients ci-dessus le passe
                                                en <strong>NC</strong>.
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* =========================================================================
                         * ONGLET 2 : DISCIPLINE & ASSIDUITÉ (MODULE 12)
                         * ========================================================================= */}
                        <TabsContent
                            value="discipline"
                            className="space-y-6 pt-4"
                        >
                            <Card className="border-border/80 shadow-xs">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
                                            <ShieldAlert className="size-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base sm:text-lg">
                                                Déchéance des Mentions
                                                Honorifiques pour Absentéisme
                                            </CardTitle>
                                            <CardDescription className="text-xs sm:text-sm">
                                                Règle officielle de
                                                neutralisation des distinctions
                                                scolaires en cas d'absences
                                                répétées non justifiées.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-5">
                                    <div className="max-w-md space-y-2">
                                        <Label
                                            htmlFor="seuil_absences"
                                            className="text-foreground text-xs font-semibold"
                                        >
                                            Seuil critique d'absences non
                                            justifiées (en heures / trimestre)
                                        </Label>
                                        <div className="flex items-center gap-3">
                                            <Input
                                                id="seuil_absences"
                                                type="number"
                                                min={0}
                                                max={200}
                                                value={
                                                    data.seuil_absences_decheance_mentions
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'seuil_absences_decheance_mentions',
                                                        parseInt(
                                                            e.target.value,
                                                        ) || 0,
                                                    )
                                                }
                                                className="w-32 text-center font-mono text-base font-bold"
                                            />
                                            <span className="text-muted-foreground text-xs font-medium">
                                                heures par trimestre
                                            </span>
                                        </div>
                                        {errors.seuil_absences_decheance_mentions && (
                                            <p className="text-xs font-medium text-rose-500">
                                                {
                                                    errors.seuil_absences_decheance_mentions
                                                }
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
                                        <div className="flex items-center gap-1.5 text-sm font-bold">
                                            <Clock className="size-4 text-amber-600" />
                                            Impact sur le procès-verbal et les
                                            bulletins de notes :
                                        </div>
                                        <p className="leading-relaxed">
                                            Lorsqu'un élève accumule un nombre
                                            d'heures d'absences non justifiées
                                            strictement supérieur à ce seuil
                                            (défaut : <strong>40 heures</strong>
                                            , conforme aux dispositions
                                            disciplinaires MINESEC Cameroun), le
                                            système :
                                        </p>
                                        <ul className="list-disc space-y-1 pl-5">
                                            <li>
                                                Annule automatiquement
                                                l'attribution du{' '}
                                                <strong>
                                                    Tableau d'Honneur (TH)
                                                </strong>
                                                , des{' '}
                                                <strong>Encouragements</strong>{' '}
                                                et des{' '}
                                                <strong>Félicitations</strong>.
                                            </li>
                                            <li>
                                                Appose une alerte réglementaire
                                                sur le bulletin officiel et le
                                                Procès-Verbal du Conseil de
                                                Classe (Module 15).
                                            </li>
                                        </ul>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* =========================================================================
                         * ONGLET 3 : CAISSE & SOLVABILITÉ FINANCIÈRE (MODULE 11)
                         * ========================================================================= */}
                        <TabsContent
                            value="finances"
                            className="space-y-6 pt-4"
                        >
                            {/* Verrou de Solvabilité */}
                            <Card className="border-border/80 shadow-xs">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
                                            <Lock className="size-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base sm:text-lg">
                                                Verrou de Solvabilité sur les
                                                Bulletins
                                            </CardTitle>
                                            <CardDescription className="text-xs sm:text-sm">
                                                Interdit le téléchargement et
                                                l'impression des bulletins pour
                                                les élèves ayant des arriérés de
                                                paiement.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div
                                        onClick={() =>
                                            setData(
                                                'verrou_solvabilite_actif',
                                                !data.verrou_solvabilite_actif,
                                            )
                                        }
                                        className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 p-4 transition-all ${
                                            data.verrou_solvabilite_actif
                                                ? 'border-rose-600 bg-rose-50/40'
                                                : 'border-border/70 hover:border-border bg-card'
                                        }`}
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-foreground text-sm font-bold">
                                                    Activer le verrou de
                                                    solvabilité
                                                </span>
                                                {data.verrou_solvabilite_actif ? (
                                                    <Badge className="bg-rose-600 text-[10px] text-white">
                                                        Actif
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[10px]"
                                                    >
                                                        Désactivé
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-muted-foreground text-xs leading-relaxed">
                                                Si activé, le bouton de
                                                téléchargement du bulletin
                                                scolaire sera verrouillé tant
                                                que le compte financier de
                                                l'élève présente une dette sur
                                                les frais exigibles.
                                            </p>
                                        </div>
                                        <div
                                            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                                                data.verrou_solvabilite_actif
                                                    ? 'bg-rose-600'
                                                    : 'bg-muted-foreground/30'
                                            }`}
                                        >
                                            <div
                                                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                                                    data.verrou_solvabilite_actif
                                                        ? 'left-5.5'
                                                        : 'left-0.5'
                                                }`}
                                            />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* =========================================================================
                         * ONGLET 4 : IDENTITÉ ADMINISTRATIVE DU CAMPUS
                         * ========================================================================= */}
                        <TabsContent
                            value="identite"
                            className="space-y-6 pt-4"
                        >
                            <Card className="border-border/80 shadow-xs">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center gap-2">
                                        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                                            <Building2 className="size-5" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base sm:text-lg">
                                                Informations Légales &
                                                Coordonnées
                                            </CardTitle>
                                            <CardDescription className="text-xs sm:text-sm">
                                                Données officielles de
                                                l'établissement déclarées aux
                                                ministères de tutelle.
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="code"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Code Établissement{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="code"
                                                value={data.code}
                                                onChange={(e) =>
                                                    setData(
                                                        'code',
                                                        e.target.value.toUpperCase(),
                                                    )
                                                }
                                                placeholder="Ex: LYC-001"
                                                className="font-mono text-sm uppercase"
                                                required
                                            />
                                            {errors.code && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.code}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2 md:col-span-2">
                                            <Label
                                                htmlFor="nom"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Nom de l'établissement
                                                (Français){' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="nom"
                                                value={data.nom}
                                                onChange={(e) =>
                                                    setData(
                                                        'nom',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Ex: Lycée Bilingue d'Application"
                                                className="text-sm"
                                                required
                                            />
                                            {errors.nom && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.nom}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                        <div className="space-y-2 md:col-span-2">
                                            <Label
                                                htmlFor="nom_en"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Nom officiel en anglais
                                            </Label>
                                            <Input
                                                id="nom_en"
                                                value={data.nom_en}
                                                onChange={(e) =>
                                                    setData(
                                                        'nom_en',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Ex: Government Bilingual High School"
                                                className="text-sm"
                                            />
                                            {errors.nom_en && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.nom_en}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="statut_juridique"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Statut Juridique{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </Label>
                                            <select
                                                id="statut_juridique"
                                                value={data.statut_juridique}
                                                onChange={(e) =>
                                                    setData(
                                                        'statut_juridique',
                                                        e.target.value as any,
                                                    )
                                                }
                                                className="border-input focus:ring-primary h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus:ring-2"
                                                required
                                            >
                                                <option value="Public">
                                                    Public (Étatique)
                                                </option>
                                                <option value="Prive_Laic">
                                                    Privé Laïc
                                                </option>
                                                <option value="Prive_Confessionnel">
                                                    Privé Confessionnel
                                                </option>
                                            </select>
                                            {errors.statut_juridique && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.statut_juridique}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="ordre_enseignement"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Ordre d'Enseignement{' '}
                                                <span className="text-rose-500">
                                                    *
                                                </span>
                                            </Label>
                                            <select
                                                id="ordre_enseignement"
                                                value={data.ordre_enseignement}
                                                onChange={(e) =>
                                                    setData(
                                                        'ordre_enseignement',
                                                        e.target.value as any,
                                                    )
                                                }
                                                className="border-input focus:ring-primary h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus:ring-2"
                                                required
                                            >
                                                <option value="Secondaire_General">
                                                    Secondaire Général
                                                </option>
                                                <option value="Secondaire_Technique">
                                                    Secondaire Technique
                                                </option>
                                                <option value="Primaire">
                                                    Primaire
                                                </option>
                                                <option value="Maternelle">
                                                    Maternelle
                                                </option>
                                                <option value="Polyvalent">
                                                    Polyvalent (Général &
                                                    Technique)
                                                </option>
                                            </select>
                                            {errors.ordre_enseignement && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.ordre_enseignement}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="chef_etablissement"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Nom du Chef d'Établissement
                                            </Label>
                                            <Input
                                                id="chef_etablissement"
                                                value={
                                                    data.nom_chef_etablissement
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'nom_chef_etablissement',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Ex: M. Paul Atangana"
                                                className="text-sm"
                                            />
                                            {errors.nom_chef_etablissement && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {
                                                        errors.nom_chef_etablissement
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="titre_chef"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Titre officiel du Chef
                                                d'Établissement (Français)
                                            </Label>
                                            <Input
                                                id="titre_chef"
                                                value={data.titre_chef}
                                                onChange={(e) =>
                                                    setData(
                                                        'titre_chef',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Ex: Le Directeur, Le Proviseur, Le Principal"
                                                className="text-sm"
                                            />
                                            <p className="text-muted-foreground text-[11px]">
                                                Titre imprimé sur les bulletins
                                                et états officiels (ex: « Le
                                                Directeur », « Le Proviseur »).
                                            </p>
                                            {errors.titre_chef && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.titre_chef}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="titre_chef_en"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Titre officiel en anglais
                                                (English Title)
                                            </Label>
                                            <Input
                                                id="titre_chef_en"
                                                value={data.titre_chef_en}
                                                onChange={(e) =>
                                                    setData(
                                                        'titre_chef_en',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Ex: The Director, The Principal, The Headmaster"
                                                className="text-sm"
                                            />
                                            <p className="text-muted-foreground text-[11px]">
                                                Titre pour les sous-systèmes ou
                                                mentions anglophones (ex: « The
                                                Director »).
                                            </p>
                                            {errors.titre_chef_en && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.titre_chef_en}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Titre officiel du responsable de classe (Professeur Principal / Maître / Maîtresse) */}
                                    <div className="space-y-3 rounded-xl border border-amber-200/70 bg-amber-50/40 p-3.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <p className="text-foreground text-xs font-bold">
                                                    Appellation du Titulaire de
                                                    Classe (Bulletins &
                                                    Pédagogie)
                                                </p>
                                                <p className="text-muted-foreground text-[11px]">
                                                    Personnalise le libellé
                                                    imprimé au bas des bulletins
                                                    et dans les attributions
                                                    selon l'ordre
                                                    d'enseignement.
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setData(
                                                            'titre_responsable_classe',
                                                            'Le Maître / La Maîtresse',
                                                        );
                                                        setData(
                                                            'titre_responsable_classe_en',
                                                            'Class Teacher',
                                                        );
                                                    }}
                                                    className="cursor-pointer rounded-md border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-100"
                                                >
                                                    Base (Maître / Maîtresse)
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setData(
                                                            'titre_responsable_classe',
                                                            'Le Professeur Principal',
                                                        );
                                                        setData(
                                                            'titre_responsable_classe_en',
                                                            'Head Teacher',
                                                        );
                                                    }}
                                                    className="border-border hover:bg-muted cursor-pointer rounded-md border bg-white px-2 py-0.5 text-[10px] font-medium"
                                                >
                                                    Secondaire (Professeur
                                                    Principal)
                                                </button>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label
                                                    htmlFor="titre_responsable_classe"
                                                    className="text-foreground text-xs font-semibold"
                                                >
                                                    Appellation (Français)
                                                </Label>
                                                <Input
                                                    id="titre_responsable_classe"
                                                    value={
                                                        data.titre_responsable_classe
                                                    }
                                                    onChange={(e) =>
                                                        setData(
                                                            'titre_responsable_classe',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Ex: Le Maître / La Maîtresse, Le Professeur Principal"
                                                    className="bg-background text-sm"
                                                />
                                                {errors.titre_responsable_classe && (
                                                    <p className="text-xs font-medium text-rose-500">
                                                        {
                                                            errors.titre_responsable_classe
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label
                                                    htmlFor="titre_responsable_classe_en"
                                                    className="text-foreground text-xs font-semibold"
                                                >
                                                    Appellation en anglais
                                                    (English)
                                                </Label>
                                                <Input
                                                    id="titre_responsable_classe_en"
                                                    value={
                                                        data.titre_responsable_classe_en
                                                    }
                                                    onChange={(e) =>
                                                        setData(
                                                            'titre_responsable_classe_en',
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Ex: Class Teacher, Head Teacher"
                                                    className="bg-background text-sm"
                                                />
                                                {errors.titre_responsable_classe_en && (
                                                    <p className="text-xs font-medium text-rose-500">
                                                        {
                                                            errors.titre_responsable_classe_en
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="email"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Email de contact
                                            </Label>
                                            <Input
                                                id="email"
                                                type="email"
                                                value={data.email}
                                                onChange={(e) =>
                                                    setData(
                                                        'email',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="campus@ecole.org"
                                                className="text-sm"
                                            />
                                            {errors.email && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.email}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="tel1"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Téléphone 1
                                            </Label>
                                            <Input
                                                id="tel1"
                                                value={data.telephone_1}
                                                onChange={(e) =>
                                                    setData(
                                                        'telephone_1',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="+237 600 000 000"
                                                className="font-mono text-sm"
                                            />
                                            {errors.telephone_1 && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.telephone_1}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="tel2"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Téléphone 2
                                            </Label>
                                            <Input
                                                id="tel2"
                                                value={data.telephone_2}
                                                onChange={(e) =>
                                                    setData(
                                                        'telephone_2',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="+237 677 000 000"
                                                className="font-mono text-sm"
                                            />
                                            {errors.telephone_2 && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.telephone_2}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="adresse"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Adresse physique / Quartier
                                            </Label>
                                            <Input
                                                id="adresse"
                                                value={data.adresse}
                                                onChange={(e) =>
                                                    setData(
                                                        'adresse',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Ex: Quartier Omnisports, Yaoundé"
                                                className="text-sm"
                                            />
                                            {errors.adresse && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.adresse}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="decret"
                                                className="text-foreground text-xs font-semibold"
                                            >
                                                Décret / Arrêté ministériel de
                                                création
                                            </Label>
                                            <Input
                                                id="decret"
                                                value={data.decret_creation}
                                                onChange={(e) =>
                                                    setData(
                                                        'decret_creation',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Ex: Arrêté N° 045/B1/1464/MINESEC du 12/08/2015"
                                                className="text-sm"
                                            />
                                            {errors.decret_creation && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.decret_creation}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Section Logo / Blason Officiel du Campus */}
                                    <div className="border-border/60 border-t pt-4">
                                        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <Label className="text-foreground text-xs font-bold">
                                                        Logo / Blason Officiel
                                                        du Campus
                                                    </Label>
                                                    <p className="text-muted-foreground text-[11px]">
                                                        Chaque établissement est
                                                        autonome et possède son
                                                        propre logo sur tous ses
                                                        états imprimables
                                                        (bulletins, certificats,
                                                        reçus).
                                                    </p>
                                                </div>
                                                {logoPreview ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                                    >
                                                        Logo propre actif
                                                    </Badge>
                                                ) : etablissement.institution
                                                      ?.logo ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-muted-foreground bg-muted/40 border-border/60 text-[10px]"
                                                    >
                                                        Repli sur logo faîtier
                                                    </Badge>
                                                ) : null}
                                            </div>

                                            <input
                                                type="file"
                                                ref={fileInputRef}
                                                onChange={(e) =>
                                                    handleImageFileChange(
                                                        e,
                                                        'logo_file',
                                                        setLogoPreview,
                                                    )
                                                }
                                                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                                className="hidden"
                                            />

                                            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-4">
                                                {logoPreview ? (
                                                    <div className="group border-border relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-white p-1 shadow-xs">
                                                        <img
                                                            src={logoPreview}
                                                            alt="Logo campus"
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleRemoveImage(
                                                                    'logo',
                                                                    'logo_file',
                                                                    setLogoPreview,
                                                                    fileInputRef,
                                                                )
                                                            }
                                                            className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-2xl bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                                                            title="Supprimer le logo (revenir au logo de l'institution)"
                                                        >
                                                            <Trash2 className="size-5" />
                                                        </button>
                                                    </div>
                                                ) : etablissement.institution
                                                      ?.logo ? (
                                                    <div
                                                        onClick={() =>
                                                            fileInputRef.current?.click()
                                                        }
                                                        className="group border-border/80 hover:border-primary/60 bg-muted/20 relative flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed p-1 transition-colors"
                                                        title="Logo hérité de l'institution faîtière (cliquer pour téléverser un logo propre)"
                                                    >
                                                        <img
                                                            src={
                                                                etablissement
                                                                    .institution
                                                                    .logo
                                                            }
                                                            alt="Logo institution (repli)"
                                                            className="max-h-full max-w-full object-contain opacity-60 transition-opacity group-hover:opacity-40"
                                                        />
                                                        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/30 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                                            <UploadCloud className="size-5" />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div
                                                        onClick={() =>
                                                            fileInputRef.current?.click()
                                                        }
                                                        className="border-border hover:border-primary/60 bg-muted/20 flex size-16 shrink-0 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-colors"
                                                        title="Cliquer pour importer un logo"
                                                    >
                                                        <UploadCloud className="text-muted-foreground size-6" />
                                                    </div>
                                                )}

                                                <div className="flex min-w-0 flex-col gap-1.5">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                fileInputRef.current?.click()
                                                            }
                                                            className="h-8 w-fit cursor-pointer justify-start gap-1.5 text-xs"
                                                        >
                                                            <UploadCloud className="size-3.5 shrink-0" />
                                                            <span>
                                                                {logoPreview
                                                                    ? 'Changer le logo'
                                                                    : 'Téléverser un logo spécifique'}
                                                            </span>
                                                        </Button>
                                                        {logoPreview && (
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    handleRemoveImage(
                                                                        'logo',
                                                                        'logo_file',
                                                                        setLogoPreview,
                                                                        fileInputRef,
                                                                    )
                                                                }
                                                                className="h-8 cursor-pointer gap-1 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="size-3.5 shrink-0" />
                                                                <span>
                                                                    Supprimer
                                                                </span>
                                                            </Button>
                                                        )}
                                                    </div>
                                                    <p className="text-muted-foreground text-[11px]">
                                                        {logoPreview
                                                            ? 'Ce logo personnalisé sera utilisé en en-tête des bulletins, relevés et certificats de ce campus.'
                                                            : etablissement
                                                                    .institution
                                                                    ?.logo
                                                              ? 'En l’absence de logo spécifique téléversé, le logo officiel de l’institution sera automatiquement appliqué lors de l’impression.'
                                                              : 'Formats acceptés : PNG, JPG, SVG, WEBP (Taille maximale : 2 Mo).'}
                                                    </p>
                                                </div>
                                            </div>
                                            {errors.logo && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.logo}
                                                </p>
                                            )}
                                        </div>

                                        {/* Section Filigrane Officiel du Campus */}
                                        <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <Label className="text-foreground text-xs font-bold">
                                                        Logo Filigrane Officiel
                                                        (Arrière-plan PDF du
                                                        Campus)
                                                    </Label>
                                                    <p className="text-muted-foreground text-[11px]">
                                                        Image apposée en
                                                        filigrane centré et
                                                        discret sur tous les
                                                        états officiels
                                                        (recommandé : PNG sans
                                                        fond).
                                                    </p>
                                                </div>
                                                {filigranePreview ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                                    >
                                                        Filigrane propre actif
                                                    </Badge>
                                                ) : etablissement.institution
                                                      ?.logo_filigrane ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-muted-foreground bg-muted/40 border-border/60 text-[10px]"
                                                    >
                                                        Repli sur filigrane
                                                        faîtier
                                                    </Badge>
                                                ) : null}
                                            </div>

                                            <input
                                                type="file"
                                                ref={filigraneInputRef}
                                                onChange={(e) =>
                                                    handleImageFileChange(
                                                        e,
                                                        'logo_filigrane_file',
                                                        setFiligranePreview,
                                                    )
                                                }
                                                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                                className="hidden"
                                            />

                                            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-4">
                                                {filigranePreview ? (
                                                    <div className="group border-border relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-white p-1 shadow-xs">
                                                        <img
                                                            src={
                                                                filigranePreview
                                                            }
                                                            alt="Filigrane campus"
                                                            className="max-h-full max-w-full object-contain opacity-65"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleRemoveImage(
                                                                    'logo_filigrane',
                                                                    'logo_filigrane_file',
                                                                    setFiligranePreview,
                                                                    filigraneInputRef,
                                                                )
                                                            }
                                                            className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-2xl bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                                                            title="Supprimer le filigrane du campus"
                                                        >
                                                            <Trash2 className="size-5" />
                                                        </button>
                                                    </div>
                                                ) : etablissement.institution
                                                      ?.logo_filigrane ? (
                                                    <div
                                                        onClick={() =>
                                                            filigraneInputRef.current?.click()
                                                        }
                                                        className="group border-border/80 hover:border-primary/60 bg-muted/20 relative flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed p-1 transition-colors"
                                                        title="Filigrane hérité de l'institution faîtière"
                                                    >
                                                        <img
                                                            src={
                                                                etablissement
                                                                    .institution
                                                                    .logo_filigrane
                                                            }
                                                            alt="Filigrane institution (repli)"
                                                            className="max-h-full max-w-full object-contain opacity-45 transition-opacity group-hover:opacity-30"
                                                        />
                                                        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/30 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                                            <UploadCloud className="size-5" />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div
                                                        onClick={() =>
                                                            filigraneInputRef.current?.click()
                                                        }
                                                        className="border-border hover:border-primary/60 bg-muted/20 flex size-16 shrink-0 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-colors"
                                                        title="Cliquer pour importer un filigrane"
                                                    >
                                                        <UploadCloud className="text-muted-foreground size-6" />
                                                    </div>
                                                )}

                                                <div className="flex min-w-0 flex-col gap-1.5">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                filigraneInputRef.current?.click()
                                                            }
                                                            className="h-8 w-fit cursor-pointer justify-start gap-1.5 text-xs"
                                                        >
                                                            <UploadCloud className="size-3.5 shrink-0" />
                                                            <span>
                                                                {filigranePreview
                                                                    ? 'Changer le filigrane'
                                                                    : 'Téléverser un filigrane spécifique'}
                                                            </span>
                                                        </Button>
                                                        {filigranePreview && (
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    handleRemoveImage(
                                                                        'logo_filigrane',
                                                                        'logo_filigrane_file',
                                                                        setFiligranePreview,
                                                                        filigraneInputRef,
                                                                    )
                                                                }
                                                                className="h-8 cursor-pointer gap-1 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="size-3.5 shrink-0" />
                                                                <span>
                                                                    Supprimer
                                                                </span>
                                                            </Button>
                                                        )}
                                                    </div>
                                                    <p className="text-muted-foreground text-[11px]">
                                                        {filigranePreview
                                                            ? 'Ce filigrane personnalisé est appliqué sur l’ensemble des documents PDF de ce campus.'
                                                            : etablissement
                                                                    .institution
                                                                    ?.logo_filigrane
                                                              ? 'En l’absence de filigrane propre, celui de l’institution faîtière est automatiquement hérité.'
                                                              : 'Formats acceptés : PNG transparent recommandé, JPG, SVG (max 2 Mo).'}
                                                    </p>
                                                </div>
                                            </div>
                                            {errors.logo_filigrane && (
                                                <p className="text-xs font-medium text-rose-500">
                                                    {errors.logo_filigrane}
                                                </p>
                                            )}
                                        </div>

                                        {/* Section Cachet Officiel, Signature de Direction & Style des Cartes Scolaires */}
                                        <div className="mt-4 space-y-4 rounded-xl border border-sky-200/80 bg-sky-50/40 p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <Label className="text-foreground flex items-center gap-1.5 text-xs font-bold">
                                                        <Stamp className="size-3.5 text-sky-600" />
                                                        Cachet Officiel,
                                                        Signature & Style des
                                                        Cartes Scolaires
                                                    </Label>
                                                    <p className="text-muted-foreground text-[11px]">
                                                        Déposez le cachet rond
                                                        (filigrane) et la
                                                        signature du chef
                                                        d’établissement (PNG
                                                        transparent recommandé,
                                                        max 2 Mo). Contrôlez
                                                        séparément l’affichage
                                                        sur les cartes scolaires
                                                        et sur les autres
                                                        états/bulletins.
                                                    </p>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                    className="h-7 bg-white text-[11px]"
                                                >
                                                    <Link
                                                        href={`/administration/eleves/cartes-scolaires?etablissement_id=${etablissement.id}`}
                                                    >
                                                        Prévisualiser la carte
                                                    </Link>
                                                </Button>
                                            </div>

                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                {/* Cachet officiel */}
                                                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                                                            <Stamp className="size-3.5 text-sky-600" />
                                                            Cachet de la
                                                            Direction
                                                        </span>
                                                        {cachetPreview && (
                                                            <Badge
                                                                variant="outline"
                                                                className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                                            >
                                                                Actif
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <input
                                                        type="file"
                                                        ref={cachetInputRef}
                                                        onChange={(e) =>
                                                            handleImageFileChange(
                                                                e,
                                                                'cachet_file',
                                                                setCachetPreview,
                                                            )
                                                        }
                                                        accept="image/png,image/jpeg,image/jpg,image/webp"
                                                        className="hidden"
                                                    />
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            onClick={() =>
                                                                cachetInputRef.current?.click()
                                                            }
                                                            className="flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-1 hover:border-sky-500"
                                                        >
                                                            {cachetPreview ? (
                                                                <img
                                                                    src={
                                                                        cachetPreview
                                                                    }
                                                                    alt="Cachet officiel"
                                                                    className="max-h-full max-w-full object-contain"
                                                                    style={{
                                                                        opacity:
                                                                            data.carte_cachet_opacite /
                                                                            100,
                                                                    }}
                                                                />
                                                            ) : (
                                                                <UploadCloud className="size-5 text-slate-400" />
                                                            )}
                                                        </div>
                                                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                                            <div className="flex flex-wrap gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() =>
                                                                        cachetInputRef.current?.click()
                                                                    }
                                                                    className="h-7 cursor-pointer gap-1 text-[11px]"
                                                                >
                                                                    <UploadCloud className="size-3" />
                                                                    {cachetPreview
                                                                        ? 'Changer'
                                                                        : 'Importer PNG'}
                                                                </Button>
                                                                {cachetPreview && (
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={() =>
                                                                            handleRemoveImage(
                                                                                'cachet_path',
                                                                                'cachet_file',
                                                                                setCachetPreview,
                                                                                cachetInputRef,
                                                                            )
                                                                        }
                                                                        className="h-7 cursor-pointer text-[11px] text-rose-600 hover:bg-rose-50"
                                                                    >
                                                                        <Trash2 className="size-3" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                            <div className="space-y-0.5">
                                                                <div className="text-muted-foreground flex justify-between text-[10px]">
                                                                    <span>
                                                                        Opacité
                                                                        filigrane
                                                                        (cartes)
                                                                    </span>
                                                                    <span className="font-bold text-slate-700">
                                                                        {
                                                                            data.carte_cachet_opacite
                                                                        }
                                                                        %
                                                                    </span>
                                                                </div>
                                                                <input
                                                                    type="range"
                                                                    min={15}
                                                                    max={90}
                                                                    step={5}
                                                                    value={
                                                                        data.carte_cachet_opacite
                                                                    }
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        setData(
                                                                            'carte_cachet_opacite',
                                                                            Number(
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            ),
                                                                        )
                                                                    }
                                                                    className="h-1.5 w-full cursor-pointer accent-sky-600"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {errors.cachet_file && (
                                                        <p className="text-[11px] text-rose-600">
                                                            {errors.cachet_file}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Signature du chef d'établissement */}
                                                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                                                            <PenTool className="size-3.5 text-emerald-600" />
                                                            Signature du Chef
                                                            d’Établissement
                                                        </span>
                                                        {signaturePreview && (
                                                            <Badge
                                                                variant="outline"
                                                                className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                                            >
                                                                Active
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <input
                                                        type="file"
                                                        ref={signatureInputRef}
                                                        onChange={(e) =>
                                                            handleImageFileChange(
                                                                e,
                                                                'signature_chef_file',
                                                                setSignaturePreview,
                                                            )
                                                        }
                                                        accept="image/png,image/jpeg,image/jpg,image/webp"
                                                        className="hidden"
                                                    />
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            onClick={() =>
                                                                signatureInputRef.current?.click()
                                                            }
                                                            className="flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-1 hover:border-emerald-500"
                                                        >
                                                            {signaturePreview ? (
                                                                <img
                                                                    src={
                                                                        signaturePreview
                                                                    }
                                                                    alt="Signature direction"
                                                                    className="max-h-full max-w-full object-contain"
                                                                />
                                                            ) : (
                                                                <UploadCloud className="size-5 text-slate-400" />
                                                            )}
                                                        </div>
                                                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                                            <div className="flex flex-wrap gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() =>
                                                                        signatureInputRef.current?.click()
                                                                    }
                                                                    className="h-7 cursor-pointer gap-1 text-[11px]"
                                                                >
                                                                    <UploadCloud className="size-3" />
                                                                    {signaturePreview
                                                                        ? 'Changer'
                                                                        : 'Importer PNG'}
                                                                </Button>
                                                                {signaturePreview && (
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={() =>
                                                                            handleRemoveImage(
                                                                                'signature_chef_path',
                                                                                'signature_chef_file',
                                                                                setSignaturePreview,
                                                                                signatureInputRef,
                                                                            )
                                                                        }
                                                                        className="h-7 cursor-pointer text-[11px] text-rose-600 hover:bg-rose-50"
                                                                    >
                                                                        <Trash2 className="size-3" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                            <p className="text-muted-foreground text-[10px]">
                                                                Formats : PNG
                                                                transparent, JPG
                                                                ou WEBP (max 2
                                                                Mo).
                                                            </p>
                                                        </div>
                                                    </div>
                                                    {errors.signature_chef_file && (
                                                        <p className="text-[11px] text-rose-600">
                                                            {
                                                                errors.signature_chef_file
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Interrupteurs de portée séparés (Cartes vs États/Bulletins) */}
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                                                    <ShieldCheck className="size-3.5 text-emerald-600" />
                                                    Portée d’application par
                                                    type de document
                                                </div>
                                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                    {[
                                                        {
                                                            key: 'afficher_cachet_cartes' as const,
                                                            label: 'Cachet sur les cartes scolaires',
                                                            hint: 'Activé par défaut',
                                                        },
                                                        {
                                                            key: 'afficher_signature_cartes' as const,
                                                            label: 'Signature sur les cartes scolaires',
                                                            hint: 'Activé par défaut',
                                                        },
                                                        {
                                                            key: 'afficher_cachet_etats' as const,
                                                            label: 'Cachet sur les bulletins & états',
                                                            hint: 'Désactivé par défaut',
                                                        },
                                                        {
                                                            key: 'afficher_signature_etats' as const,
                                                            label: 'Signature sur les bulletins & états',
                                                            hint: 'Désactivé par défaut',
                                                        },
                                                    ].map((item) => (
                                                        <label
                                                            key={item.key}
                                                            className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="text-foreground text-xs font-medium">
                                                                    {item.label}
                                                                </div>
                                                                <div className="text-muted-foreground text-[10px]">
                                                                    {item.hint}
                                                                </div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                role="switch"
                                                                aria-checked={
                                                                    data[
                                                                        item.key
                                                                    ]
                                                                }
                                                                onClick={() =>
                                                                    setData(
                                                                        item.key,
                                                                        !data[
                                                                            item
                                                                                .key
                                                                        ],
                                                                    )
                                                                }
                                                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                                                                    data[
                                                                        item.key
                                                                    ]
                                                                        ? 'bg-emerald-600'
                                                                        : 'bg-slate-300'
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm transition-transform ${
                                                                        data[
                                                                            item
                                                                                .key
                                                                        ]
                                                                            ? 'translate-x-4'
                                                                            : 'translate-x-0'
                                                                    }`}
                                                                />
                                                            </button>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Couleurs optionnelles du modèle uniforme de carte scolaire */}
                                            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                                                        <Palette className="size-3.5 text-amber-600" />
                                                        Palette de la carte
                                                        scolaire (optionnel)
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            setData(
                                                                'carte_couleur_bandeau',
                                                                DEFAULT_CARTE_BANDEAU_COLOR,
                                                            );
                                                            setData(
                                                                'carte_couleur_frise',
                                                                DEFAULT_CARTE_FRISE_COLOR,
                                                            );
                                                            setData(
                                                                'carte_cachet_opacite',
                                                                DEFAULT_CARTE_CACHET_OPACITE,
                                                            );
                                                        }}
                                                        className="h-6 cursor-pointer gap-1 text-[11px] text-slate-600"
                                                    >
                                                        <RotateCcw className="size-3" />
                                                        Défaut SYGES
                                                    </Button>
                                                </div>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {CARTE_COLOR_PRESETS.map(
                                                        (preset) => (
                                                            <button
                                                                key={preset.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    setData(
                                                                        'carte_couleur_bandeau',
                                                                        preset.bandeau,
                                                                    );
                                                                    setData(
                                                                        'carte_couleur_frise',
                                                                        preset.frise,
                                                                    );
                                                                }}
                                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] hover:border-slate-400"
                                                            >
                                                                <span
                                                                    className="size-2.5 rounded-full"
                                                                    style={{
                                                                        backgroundColor:
                                                                            preset.bandeau,
                                                                    }}
                                                                />
                                                                <span
                                                                    className="-ml-1 size-2.5 rounded-full"
                                                                    style={{
                                                                        backgroundColor:
                                                                            preset.frise,
                                                                    }}
                                                                />
                                                                <span>
                                                                    {
                                                                        preset.label
                                                                    }
                                                                </span>
                                                            </button>
                                                        ),
                                                    )}
                                                </div>
                                                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="color"
                                                            value={
                                                                /^#[0-9A-Fa-f]{6}$/.test(
                                                                    data.carte_couleur_bandeau,
                                                                )
                                                                    ? data.carte_couleur_bandeau
                                                                    : DEFAULT_CARTE_BANDEAU_COLOR
                                                            }
                                                            onChange={(e) =>
                                                                setData(
                                                                    'carte_couleur_bandeau',
                                                                    e.target.value.toUpperCase(),
                                                                )
                                                            }
                                                            className="h-8 w-9 cursor-pointer rounded border border-slate-300 p-0.5"
                                                        />
                                                        <div className="flex-1">
                                                            <div className="text-muted-foreground text-[10px]">
                                                                Bandeau titre
                                                            </div>
                                                            <Input
                                                                value={
                                                                    data.carte_couleur_bandeau
                                                                }
                                                                onChange={(e) =>
                                                                    setData(
                                                                        'carte_couleur_bandeau',
                                                                        e.target.value.toUpperCase(),
                                                                    )
                                                                }
                                                                maxLength={7}
                                                                className="h-7 font-mono text-xs uppercase"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="color"
                                                            value={
                                                                /^#[0-9A-Fa-f]{6}$/.test(
                                                                    data.carte_couleur_frise,
                                                                )
                                                                    ? data.carte_couleur_frise
                                                                    : DEFAULT_CARTE_FRISE_COLOR
                                                            }
                                                            onChange={(e) =>
                                                                setData(
                                                                    'carte_couleur_frise',
                                                                    e.target.value.toUpperCase(),
                                                                )
                                                            }
                                                            className="h-8 w-9 cursor-pointer rounded border border-slate-300 p-0.5"
                                                        />
                                                        <div className="flex-1">
                                                            <div className="text-muted-foreground text-[10px]">
                                                                Frise décorative
                                                                (vague)
                                                            </div>
                                                            <Input
                                                                value={
                                                                    data.carte_couleur_frise
                                                                }
                                                                onChange={(e) =>
                                                                    setData(
                                                                        'carte_couleur_frise',
                                                                        e.target.value.toUpperCase(),
                                                                    )
                                                                }
                                                                maxLength={7}
                                                                className="h-7 font-mono text-xs uppercase"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>

                    {/* Barre d'action inférieure de validation empilée sur mobile */}
                    <div className="border-border/70 flex flex-col-reverse gap-2.5 border-t pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            asChild
                            className="w-full cursor-pointer text-xs sm:w-auto"
                        >
                            <Link href="/administration/institution">
                                Annuler
                            </Link>
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing || !isDirty}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 w-full cursor-pointer gap-2 text-xs shadow-sm sm:w-auto"
                        >
                            <Save className="size-4 shrink-0" />
                            <span>
                                {processing
                                    ? 'Enregistrement en cours...'
                                    : 'Enregistrer les modifications'}
                            </span>
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

/**
 * Fil d'Ariane (Breadcrumbs) pour la page de configuration des paramètres d'un établissement / campus.
 */
EtablissementSettings.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Institution & Campus',
            href: '/administration/institution',
        },
        {
            title: 'Paramètres du Campus',
            href: '/administration/institution',
        },
    ],
};
