import { Head, Link, useForm } from '@inertiajs/react';
import {
    School,
    ArrowLeft,
    Building2,
    Save,
    Shield,
    Phone,
    Mail,
    Globe,
    RotateCcw,
    Trash2,
    UploadCloud,
} from 'lucide-react';
import React, { useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * Interface représentant les données de l'Institution scolaire faîtière.
 */
interface InstitutionData {
    id?: number;
    code: string;
    sigle?: string | null;
    nom: string;
    nom_en?: string | null;
    devise?: string | null;
    devise_en?: string | null;
    logo?: string | null;
    logo_filigrane?: string | null;
    email?: string | null;
    telephone_1?: string | null;
    telephone_2?: string | null;
    boite_postale?: string | null;
    site_web?: string | null;
    region?: string | null;
    region_en?: string | null;
    departement?: string | null;
    departement_en?: string | null;
    arrondissement?: string | null;
    arrondissement_en?: string | null;
    ville?: string | null;
    delegation_regionale?: string | null;
    delegation_regionale_en?: string | null;
    delegation_departementale?: string | null;
    delegation_departementale_en?: string | null;
}

/**
 * Propriétés attendues par la page dédiée d'édition de l'institution.
 */
interface EditInstitutionProps {
    institution: InstitutionData;
    flash?: {
        success?: string;
        error?: string;
    };
}

/**
 * Page dédiée à la création et modification de l'Institution faîtière.
 *
 * Conçue pour offrir un espace de travail confortable et aéré permettant de renseigner
 * facilement l'ensemble des données juridiques, bilingues, territoriales et administratives.
 *
 * @param {EditInstitutionProps} props Les propriétés transmises par le contrôleur Inertia.
 * @returns {JSX.Element} La vue du formulaire complet de l'institution.
 */
export default function EditInstitution({
    institution,
    flash,
}: EditInstitutionProps) {
    // Référence de mémorisation pour éviter les doubles déclenchements de toast
    const lastToastRef = React.useRef<string | null>(null);

    // Gestion des toasts de notification en haut à droite avec style vert pour le succès et déduplication
    useEffect(() => {
        if (flash?.success && lastToastRef.current !== flash.success) {
            lastToastRef.current = flash.success;
            toast.success(flash.success, {
                id: 'institution-edit-success',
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
                id: 'institution-edit-error',
            });
        }
    }, [flash]);

    // Gestion de l'état de prévisualisation des logos (principal + filigrane) et références input
    const [logoPreview, setLogoPreview] = React.useState<string | null>(
        institution.logo || null,
    );
    const [filigranePreview, setFiligranePreview] = React.useState<
        string | null
    >(institution.logo_filigrane || null);
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const filigraneInputRef = React.useRef<HTMLInputElement | null>(null);

    // Initialisation du formulaire Inertia avec l'ensemble des champs
    const { data, setData, post, processing, errors, isDirty, reset } =
        useForm<{
            code: string;
            sigle: string;
            nom: string;
            nom_en: string;
            devise: string;
            devise_en: string;
            logo: string;
            logo_file: File | null;
            logo_filigrane: string;
            logo_filigrane_file: File | null;
            _method: string;
            email: string;
            telephone_1: string;
            telephone_2: string;
            boite_postale: string;
            site_web: string;
            region: string;
            region_en: string;
            departement: string;
            departement_en: string;
            arrondissement: string;
            arrondissement_en: string;
            ville: string;
            delegation_regionale: string;
            delegation_regionale_en: string;
            delegation_departementale: string;
            delegation_departementale_en: string;
        }>({
            code: institution.code || '',
            sigle: institution.sigle || '',
            nom: institution.nom || '',
            nom_en: institution.nom_en || '',
            devise: institution.devise || '',
            devise_en: institution.devise_en || '',
            logo: institution.logo || '',
            logo_file: null,
            logo_filigrane: institution.logo_filigrane || '',
            logo_filigrane_file: null,
            _method: 'put',
            email: institution.email || '',
            telephone_1: institution.telephone_1 || '',
            telephone_2: institution.telephone_2 || '',
            boite_postale: institution.boite_postale || '',
            site_web: institution.site_web || '',
            region: institution.region || '',
            region_en: institution.region_en || '',
            departement: institution.departement || '',
            departement_en: institution.departement_en || '',
            arrondissement: institution.arrondissement || '',
            arrondissement_en: institution.arrondissement_en || '',
            ville: institution.ville || '',
            delegation_regionale: institution.delegation_regionale || '',
            delegation_regionale_en: institution.delegation_regionale_en || '',
            delegation_departementale:
                institution.delegation_departementale || '',
            delegation_departementale_en:
                institution.delegation_departementale_en || '',
        });

    /**
     * Valide la taille d'un fichier image (<= 2 Mo) et met à jour le champ et son aperçu.
     *
     * @param {React.ChangeEvent<HTMLInputElement>} e Événement de sélection de fichier.
     * @param {'logo_file' | 'logo_filigrane_file'} field Nom du champ Inertia cible.
     * @param {(url: string | null) => void} setPreview Mutateur de l'URL de prévisualisation.
     */
    const handleImageFileSelect = (
        e: React.ChangeEvent<HTMLInputElement>,
        field: 'logo_file' | 'logo_filigrane_file',
        setPreview: React.Dispatch<React.SetStateAction<string | null>>,
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            toast.error(
                'Le fichier est trop volumineux. Taille maximale : 2 Mo.',
            );
            return;
        }
        setData(field, file);
        setPreview(URL.createObjectURL(file));
    };

    /**
     * Supprime le logo ou le filigrane sélectionné.
     *
     * @param {'logo' | 'logo_filigrane'} pathField Champ chemin texte.
     * @param {'logo_file' | 'logo_filigrane_file'} fileField Champ fichier multipart.
     * @param {React.Dispatch<React.SetStateAction<string | null>>} setPreview Mutateur d'aperçu.
     * @param {React.RefObject<HTMLInputElement | null>} inputRef Référence vers l'input fichier.
     */
    const handleRemoveImage = (
        pathField: 'logo' | 'logo_filigrane',
        fileField: 'logo_file' | 'logo_filigrane_file',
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
     * Soumission du formulaire pour enregistrement des données avec support multipart.
     *
     * @param {React.FormEvent} e Événement de soumission.
     */
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/administration/institution', {
            preserveScroll: true,
            forceFormData: true,
        });
    };

    return (
        <>
            <Head title="Configuration de l'Institution - Administration" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête avec bouton retour et actions rapides adaptées mobile */}
                <div className="border-border/70 flex min-w-0 flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <div className="text-muted-foreground mb-1 flex items-center gap-2 text-xs">
                            <Link
                                href="/administration/institution"
                                className="hover:text-foreground inline-flex cursor-pointer items-center gap-1 font-medium transition-colors"
                            >
                                <ArrowLeft className="size-3.5 shrink-0" />
                                <span>Retour à l'arborescence académique</span>
                            </Link>
                        </div>
                        <h1 className="text-foreground flex items-center gap-2.5 text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
                            <School className="size-6 shrink-0 text-teal-600 sm:size-7" />
                            <span>Configuration de l'Institution Faîtière</span>
                        </h1>
                        <p className="text-muted-foreground text-xs sm:text-sm">
                            Définissez l'identité bilingue, les tutelles
                            ministérielles et les coordonnées officielles de
                            votre groupe scolaire.
                        </p>
                    </div>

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
                            className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 cursor-pointer gap-2 text-xs"
                        >
                            <Save className="size-4 shrink-0" />
                            <span>
                                {processing
                                    ? 'Enregistrement...'
                                    : 'Enregistrer les modifications'}
                            </span>
                        </Button>
                    </div>
                </div>

                {/* Formulaire principal découpé en cartes spacieuses */}
                <form onSubmit={handleSubmit} className="space-y-8">
                    {/* CARTE 1 : IDENTITÉ OFFICIELLE & BILINGUISME */}
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-indigo-100/70 to-slate-200/80 px-6 py-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-700 font-bold text-white shadow-xs">
                                <Building2 className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-slate-900">
                                    Identité & Bilinguisme Officiel
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Informations juridiques utilisées sur
                                    l'ensemble des entêtes de documents
                                    (Bulletins, Relevés, Attestations).
                                </p>
                            </div>
                        </div>

                        <div className="bg-card space-y-6 p-6">
                            {/* LIGNE 1 : Nom bilingue FR et EN en colonnes miroir (Priorité 1 de lecture) */}
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <div className="space-y-1.5 rounded-xl border border-slate-200/60 bg-slate-50/60 p-4">
                                    <Label
                                        htmlFor="nom"
                                        className="text-foreground flex items-center gap-1 text-xs font-semibold"
                                    >
                                        <span>🇫🇷 Nom Officiel (Français)</span>{' '}
                                        <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="nom"
                                        value={data.nom}
                                        onChange={(e) =>
                                            setData('nom', e.target.value)
                                        }
                                        placeholder="GROUPE SCOLAIRE BILINGUE SAINT JOSEPH"
                                        className="text-sm font-semibold"
                                        required
                                    />
                                    {errors.nom && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.nom}
                                        </p>
                                    )}
                                    <p className="text-muted-foreground text-[11px]">
                                        Apparaît sur l'en-tête gauche des
                                        documents officiels.
                                    </p>
                                </div>

                                <div className="space-y-1.5 rounded-xl border border-slate-200/60 bg-slate-50/60 p-4">
                                    <Label
                                        htmlFor="nom_en"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        🇬🇧 Official Name (English)
                                    </Label>
                                    <Input
                                        id="nom_en"
                                        value={data.nom_en || ''}
                                        onChange={(e) =>
                                            setData('nom_en', e.target.value)
                                        }
                                        placeholder="SAINT JOSEPH BILINGUAL SCHOOL GROUP"
                                        className="text-sm font-semibold"
                                    />
                                    {errors.nom_en && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.nom_en}
                                        </p>
                                    )}
                                    <p className="text-muted-foreground text-[11px]">
                                        Apparaît sur l'en-tête droit des
                                        documents officiels.
                                    </p>
                                </div>
                            </div>

                            {/* LIGNE 2 : Devise bilingue FR et EN */}
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="devise"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        🇫🇷 Devise Officielle (Français)
                                    </Label>
                                    <Input
                                        id="devise"
                                        value={data.devise || ''}
                                        onChange={(e) =>
                                            setData('devise', e.target.value)
                                        }
                                        placeholder="ex: Discipline - Travail - Succès"
                                        className="text-sm"
                                    />
                                    {errors.devise && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.devise}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="devise_en"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        🇬🇧 Official Motto (English)
                                    </Label>
                                    <Input
                                        id="devise_en"
                                        value={data.devise_en || ''}
                                        onChange={(e) =>
                                            setData('devise_en', e.target.value)
                                        }
                                        placeholder="ex: Discipline - Hard Work - Success"
                                        className="text-sm"
                                    />
                                    {errors.devise_en && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.devise_en}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* LIGNE 3 : Sigle / Acronyme du Groupe & Logo avec Prévisualisation */}
                            <div className="border-border/60 grid grid-cols-1 gap-6 border-t pt-3 sm:grid-cols-2">
                                {/* Sigle / Acronyme */}
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="sigle"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Sigle / Acronyme du Groupe Scolaire
                                    </Label>
                                    <Input
                                        id="sigle"
                                        value={data.sigle || ''}
                                        onChange={(e) =>
                                            setData('sigle', e.target.value)
                                        }
                                        placeholder="ex: GSB-STP, CS-NDN"
                                        className="font-mono text-sm uppercase"
                                    />
                                    {errors.sigle && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.sigle}
                                        </p>
                                    )}
                                    <p className="text-muted-foreground text-[11px]">
                                        Appellation abrégée de l'institution
                                        (affichée en en-tête des documents et
                                        bulletins).
                                    </p>
                                </div>

                                {/* Logo Officiel avec Prévisualisation et Sélecteur de fichier */}
                                <div className="space-y-1.5">
                                    <Label className="text-foreground text-xs font-semibold">
                                        Logo / Blason Officiel
                                    </Label>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={(e) =>
                                            handleImageFileSelect(
                                                e,
                                                'logo_file',
                                                setLogoPreview,
                                            )
                                        }
                                        accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                        className="hidden"
                                    />
                                    <div className="flex items-center gap-3">
                                        {logoPreview ? (
                                            <div className="group border-border relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-slate-50 p-1 shadow-xs">
                                                <img
                                                    src={logoPreview}
                                                    alt="Logo officiel"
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
                                                    className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-xl bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                                                    title="Supprimer le logo"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        ) : (
                                            <div
                                                onClick={() =>
                                                    fileInputRef.current?.click()
                                                }
                                                className="border-border hover:border-primary/60 bg-muted/20 flex size-14 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors"
                                                title="Cliquer pour importer une image"
                                            >
                                                <UploadCloud className="text-muted-foreground size-5" />
                                            </div>
                                        )}

                                        <div className="flex min-w-0 flex-col gap-1">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    fileInputRef.current?.click()
                                                }
                                                className="h-8 w-fit cursor-pointer justify-start gap-1.5 text-xs"
                                            >
                                                <UploadCloud className="size-3.5" />
                                                <span>
                                                    {logoPreview
                                                        ? 'Changer'
                                                        : 'Sélectionner'}
                                                </span>
                                            </Button>
                                            <p className="text-muted-foreground truncate text-[10px]">
                                                PNG, JPG, SVG (max 2Mo)
                                            </p>
                                        </div>
                                    </div>
                                    {errors.logo && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.logo}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Logo Filigrane Officiel (Fond des États PDF) */}
                            <div className="border-border/70 bg-muted/20 space-y-2.5 rounded-xl border p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <Label className="text-foreground text-xs font-bold">
                                            Logo Filigrane Officiel (Fond des
                                            États & Bulletins PDF)
                                        </Label>
                                        <p className="text-muted-foreground text-[11px]">
                                            Apposé en arrière-plan centré et
                                            semi-transparent sur tous les états
                                            officiels (recommandé : PNG
                                            transparent). Les campus en héritent
                                            par défaut.
                                        </p>
                                    </div>
                                    {filigranePreview && (
                                        <Badge
                                            variant="outline"
                                            className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                        >
                                            Filigrane actif
                                        </Badge>
                                    )}
                                </div>
                                <input
                                    type="file"
                                    ref={filigraneInputRef}
                                    onChange={(e) =>
                                        handleImageFileSelect(
                                            e,
                                            'logo_filigrane_file',
                                            setFiligranePreview,
                                        )
                                    }
                                    accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                    className="hidden"
                                />
                                <div className="flex items-center gap-3">
                                    {filigranePreview ? (
                                        <div className="group border-border relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white p-1.5 shadow-xs">
                                            <img
                                                src={filigranePreview}
                                                alt="Filigrane officiel"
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
                                                className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-xl bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                                                title="Supprimer le filigrane"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div
                                            onClick={() =>
                                                filigraneInputRef.current?.click()
                                            }
                                            className="border-border hover:border-primary/60 bg-background flex size-16 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors"
                                            title="Cliquer pour importer un filigrane"
                                        >
                                            <UploadCloud className="text-muted-foreground size-5" />
                                        </div>
                                    )}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                filigraneInputRef.current?.click()
                                            }
                                            className="h-8 cursor-pointer gap-1.5 text-xs"
                                        >
                                            <UploadCloud className="size-3.5" />
                                            <span>
                                                {filigranePreview
                                                    ? 'Changer le filigrane'
                                                    : 'Téléverser un filigrane'}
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
                                                <Trash2 className="size-3.5" />
                                                <span>Supprimer</span>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                {errors.logo_filigrane && (
                                    <p className="text-[11px] text-rose-500">
                                        {errors.logo_filigrane}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* CARTE 2 : TUTELLE MINISTÉRIELLE & DÉCOUPAGE TERRITORIAL */}
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-emerald-100/70 to-slate-200/80 px-6 py-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-emerald-600 to-teal-700 font-bold text-white shadow-xs">
                                <Shield className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-slate-900">
                                    Tutelle Administrative & Localisation
                                    Géographique
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Spécificités réglementaires camerounaises
                                    (Délégations MINESEC / MINEDUB, Région,
                                    Département).
                                </p>
                            </div>
                        </div>

                        <div className="bg-card space-y-5 p-6">
                            {/* Délégations Régionales & Départementales */}
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="delegation_regionale"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        🇫🇷 Délégation Régionale de Tutelle (FR)
                                    </Label>
                                    <Input
                                        id="delegation_regionale"
                                        value={data.delegation_regionale || ''}
                                        onChange={(e) =>
                                            setData(
                                                'delegation_regionale',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Délégation Régionale des Enseignements Secondaires du Littoral"
                                        className="text-sm"
                                    />
                                    {errors.delegation_regionale && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.delegation_regionale}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="delegation_regionale_en"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        🇬🇧 Regional Delegation of Tutelage (EN)
                                    </Label>
                                    <Input
                                        id="delegation_regionale_en"
                                        value={
                                            data.delegation_regionale_en || ''
                                        }
                                        onChange={(e) =>
                                            setData(
                                                'delegation_regionale_en',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Regional Delegation of Secondary Education for the Littoral"
                                        className="text-sm"
                                    />
                                    {errors.delegation_regionale_en && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.delegation_regionale_en}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="delegation_departementale"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        🇫🇷 Délégation Départementale (FR)
                                    </Label>
                                    <Input
                                        id="delegation_departementale"
                                        value={
                                            data.delegation_departementale || ''
                                        }
                                        onChange={(e) =>
                                            setData(
                                                'delegation_departementale',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Délégation Départementale du Wouri"
                                        className="text-sm"
                                    />
                                    {errors.delegation_departementale && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.delegation_departementale}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="delegation_departementale_en"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        🇬🇧 Divisional Delegation (EN)
                                    </Label>
                                    <Input
                                        id="delegation_departementale_en"
                                        value={
                                            data.delegation_departementale_en ||
                                            ''
                                        }
                                        onChange={(e) =>
                                            setData(
                                                'delegation_departementale_en',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Divisional Delegation of Wouri"
                                        className="text-sm"
                                    />
                                    {errors.delegation_departementale_en && (
                                        <p className="text-[11px] text-rose-500">
                                            {
                                                errors.delegation_departementale_en
                                            }
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Découpage territorial */}
                            <div className="grid grid-cols-1 gap-5 pt-2 sm:grid-cols-2 md:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="region"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Région Administrative (FR)
                                    </Label>
                                    <Input
                                        id="region"
                                        value={data.region || ''}
                                        onChange={(e) =>
                                            setData('region', e.target.value)
                                        }
                                        placeholder="ex: Littoral"
                                        className="text-sm"
                                    />
                                    {errors.region && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.region}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="region_en"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Region (EN)
                                    </Label>
                                    <Input
                                        id="region_en"
                                        value={data.region_en || ''}
                                        onChange={(e) =>
                                            setData('region_en', e.target.value)
                                        }
                                        placeholder="ex: Littoral Region"
                                        className="text-sm"
                                    />
                                    {errors.region_en && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.region_en}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="ville"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Ville / Siège
                                    </Label>
                                    <Input
                                        id="ville"
                                        value={data.ville || ''}
                                        onChange={(e) =>
                                            setData('ville', e.target.value)
                                        }
                                        placeholder="ex: Douala"
                                        className="text-sm"
                                    />
                                    {errors.ville && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.ville}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="departement"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Département (FR)
                                    </Label>
                                    <Input
                                        id="departement"
                                        value={data.departement || ''}
                                        onChange={(e) =>
                                            setData(
                                                'departement',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Wouri"
                                        className="text-sm"
                                    />
                                    {errors.departement && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.departement}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="departement_en"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Division (EN)
                                    </Label>
                                    <Input
                                        id="departement_en"
                                        value={data.departement_en || ''}
                                        onChange={(e) =>
                                            setData(
                                                'departement_en',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Wouri Division"
                                        className="text-sm"
                                    />
                                    {errors.departement_en && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.departement_en}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="arrondissement"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Arrondissement (FR)
                                    </Label>
                                    <Input
                                        id="arrondissement"
                                        value={data.arrondissement || ''}
                                        onChange={(e) =>
                                            setData(
                                                'arrondissement',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Douala 5ème"
                                        className="text-sm"
                                    />
                                    {errors.arrondissement && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.arrondissement}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="arrondissement_en"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Sub-Division (EN)
                                    </Label>
                                    <Input
                                        id="arrondissement_en"
                                        value={data.arrondissement_en || ''}
                                        onChange={(e) =>
                                            setData(
                                                'arrondissement_en',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Douala V"
                                        className="text-sm"
                                    />
                                    {errors.arrondissement_en && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.arrondissement_en}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* CARTE 3 : COORDONNÉES OFFICIELLES & CONTACTS */}
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-amber-100/70 to-slate-200/80 px-6 py-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-amber-500 to-amber-600 font-bold text-white shadow-xs">
                                <Phone className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-slate-900">
                                    Coordonnées Officielles & Contact
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Canaux de communication officiels de
                                    l'institution avec les parents et
                                    l'administration.
                                </p>
                            </div>
                        </div>

                        <div className="bg-card space-y-5 p-6">
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="email"
                                        className="text-foreground flex items-center gap-1.5 text-xs font-semibold"
                                    >
                                        <Mail className="text-muted-foreground size-3.5" />{' '}
                                        Email Officiel
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={data.email || ''}
                                        onChange={(e) =>
                                            setData('email', e.target.value)
                                        }
                                        placeholder="contact@institution.org"
                                        className="text-sm"
                                    />
                                    {errors.email && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.email}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="telephone_1"
                                        className="text-foreground flex items-center gap-1.5 text-xs font-semibold"
                                    >
                                        <Phone className="text-muted-foreground size-3.5" />{' '}
                                        Téléphone Principal
                                    </Label>
                                    <Input
                                        id="telephone_1"
                                        value={data.telephone_1 || ''}
                                        onChange={(e) =>
                                            setData(
                                                'telephone_1',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="+237 699 00 00 00"
                                        className="text-sm"
                                    />
                                    {errors.telephone_1 && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.telephone_1}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="telephone_2"
                                        className="text-foreground flex items-center gap-1.5 text-xs font-semibold"
                                    >
                                        <Phone className="text-muted-foreground size-3.5" />{' '}
                                        Téléphone Secondaire
                                    </Label>
                                    <Input
                                        id="telephone_2"
                                        value={data.telephone_2 || ''}
                                        onChange={(e) =>
                                            setData(
                                                'telephone_2',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="+237 677 00 00 00"
                                        className="text-sm"
                                    />
                                    {errors.telephone_2 && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.telephone_2}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-5 pt-2 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="boite_postale"
                                        className="text-foreground text-xs font-semibold"
                                    >
                                        Boîte Postale (BP / P.O. Box)
                                    </Label>
                                    <Input
                                        id="boite_postale"
                                        value={data.boite_postale || ''}
                                        onChange={(e) =>
                                            setData(
                                                'boite_postale',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: B.P. 1245 Douala"
                                        className="text-sm"
                                    />
                                    {errors.boite_postale && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.boite_postale}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="site_web"
                                        className="text-foreground flex items-center gap-1.5 text-xs font-semibold"
                                    >
                                        <Globe className="text-muted-foreground size-3.5" />{' '}
                                        Site Web Officiel
                                    </Label>
                                    <Input
                                        id="site_web"
                                        value={data.site_web || ''}
                                        onChange={(e) =>
                                            setData('site_web', e.target.value)
                                        }
                                        placeholder="https://www.institution.org"
                                        className="text-sm"
                                    />
                                    {errors.site_web && (
                                        <p className="text-[11px] text-rose-500">
                                            {errors.site_web}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* BARRE D'ACTIONS INFÉRIEURE EMPILABLE SUR MOBILE */}
                    <div className="border-border/60 flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => reset()}
                            disabled={!isDirty || processing}
                            className="text-muted-foreground hover:text-foreground w-full cursor-pointer gap-1.5 text-xs sm:w-auto"
                        >
                            <RotateCcw className="size-3.5 shrink-0" />
                            <span>Réinitialiser les modifications</span>
                        </Button>

                        <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:gap-3">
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
                                className="bg-primary text-primary-foreground hover:bg-primary/90 w-full cursor-pointer gap-2 text-xs sm:w-auto"
                            >
                                <Save className="size-4 shrink-0" />
                                <span>
                                    {processing
                                        ? 'Enregistrement...'
                                        : 'Enregistrer les modifications'}
                                </span>
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}

/**
 * Fil d'Ariane du Layout racine pour la page de configuration de l'institution.
 */
EditInstitution.layout = {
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
            title: "Configuration de l'Institution",
            href: '/administration/institution/edit',
        },
    ],
};
