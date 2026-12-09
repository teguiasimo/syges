import { Link, useForm } from '@inertiajs/react';
import {
    ExternalLink,
    Palette,
    PenTool,
    RotateCcw,
    RotateCw,
    Save,
    ShieldCheck,
    Stamp,
    Trash2,
    UploadCloud,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    CARTE_COLOR_PRESETS,
    CarteScolairePreview,
    DEFAULT_CARTE_BANDEAU_COLOR,
    DEFAULT_CARTE_CACHET_OPACITE,
    DEFAULT_CARTE_FRISE_COLOR,
} from '@/components/eleves/carte-scolaire-preview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import type { EtablissementRef, Inscription } from '@/types/eleve';

/**
 * Propriétés du modal de configuration rapide de la carte scolaire d'un établissement.
 */
interface CarteScolaireConfigDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    etablissement: EtablissementRef;
    sampleInscription?: Inscription | null;
    anneeNomFallback?: string;
}

/**
 * Interrupteur accessible (switch) cohérent avec l'ergonomie SYGES.
 *
 * @param {{ checked: boolean; onChange: (val: boolean) => void; id: string; label: string; description: string; badge?: string }} props
 * @returns {JSX.Element}
 */
function ScopeToggleRow({
    id,
    checked,
    onChange,
    label,
    description,
    badge,
}: {
    id: string;
    checked: boolean;
    onChange: (val: boolean) => void;
    label: string;
    description: string;
    badge?: string;
}) {
    return (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                    <Label
                        htmlFor={id}
                        className="text-foreground cursor-pointer text-xs font-semibold"
                    >
                        {label}
                    </Label>
                    {badge && (
                        <Badge
                            variant="outline"
                            className="border-slate-200 bg-slate-50 px-1.5 py-0 text-[10px] text-slate-600"
                        >
                            {badge}
                        </Badge>
                    )}
                </div>
                <p className="text-muted-foreground mt-0.5 text-[11px] leading-snug">
                    {description}
                </p>
            </div>
            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:ring-2 focus:ring-sky-500 focus:ring-offset-1 focus:outline-none ${
                    checked ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
            >
                <span
                    className={`pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm transition-transform ${
                        checked ? 'translate-x-4' : 'translate-x-0'
                    }`}
                />
            </button>
        </div>
    );
}

/**
 * Fond en damier discret permettant de visualiser immédiatement la transparence d'un cachet ou d'une signature PNG.
 */
const CHECKERBOARD_STYLE: React.CSSProperties = {
    backgroundImage:
        'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
    backgroundSize: '10px 10px',
    backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
    backgroundColor: '#ffffff',
};

/**
 * Modal de configuration rapide du cachet en filigrane, de la signature de direction,
 * des interrupteurs de portée (Cartes vs États/Bulletins) et des couleurs du modèle uniforme
 * directement depuis le module Cartes Scolaires, avec aperçu en direct.
 *
 * @param {CarteScolaireConfigDialogProps} props État d'ouverture, établissement cible et élève témoin.
 * @returns {JSX.Element}
 */
export function CarteScolaireConfigDialog({
    open,
    onOpenChange,
    etablissement,
    sampleInscription,
    anneeNomFallback,
}: CarteScolaireConfigDialogProps) {
    const cachetInputRef = useRef<HTMLInputElement | null>(null);
    const signatureInputRef = useRef<HTMLInputElement | null>(null);
    const [previewSide, setPreviewSide] = useState<'recto' | 'verso'>('recto');

    const [cachetPreview, setCachetPreview] = useState<string | null>(
        etablissement.cachet_path || null,
    );
    const [signaturePreview, setSignaturePreview] = useState<string | null>(
        etablissement.signature_chef_path || null,
    );

    const { data, setData, post, processing, errors, clearErrors } = useForm<{
        cachet_file: File | null;
        signature_chef_file: File | null;
        remove_cachet: boolean;
        remove_signature: boolean;
        afficher_cachet_cartes: boolean;
        afficher_signature_cartes: boolean;
        afficher_cachet_etats: boolean;
        afficher_signature_etats: boolean;
        carte_cachet_opacite: number;
        carte_couleur_bandeau: string;
        carte_couleur_frise: string;
    }>({
        cachet_file: null,
        signature_chef_file: null,
        remove_cachet: false,
        remove_signature: false,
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
    });

    // Ré-synchronise le formulaire à l'ouverture ou lors d'un changement d'établissement actif
    useEffect(() => {
        if (!open) return;
        setData({
            cachet_file: null,
            signature_chef_file: null,
            remove_cachet: false,
            remove_signature: false,
            afficher_cachet_cartes:
                etablissement.afficher_cachet_cartes ?? true,
            afficher_signature_cartes:
                etablissement.afficher_signature_cartes ?? true,
            afficher_cachet_etats: etablissement.afficher_cachet_etats ?? false,
            afficher_signature_etats:
                etablissement.afficher_signature_etats ?? false,
            carte_cachet_opacite:
                etablissement.carte_cachet_opacite ??
                DEFAULT_CARTE_CACHET_OPACITE,
            carte_couleur_bandeau:
                etablissement.carte_couleur_bandeau ||
                DEFAULT_CARTE_BANDEAU_COLOR,
            carte_couleur_frise:
                etablissement.carte_couleur_frise || DEFAULT_CARTE_FRISE_COLOR,
        });
        setCachetPreview(etablissement.cachet_path || null);
        setSignaturePreview(etablissement.signature_chef_path || null);
        clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, etablissement.id]);

    /**
     * Valide le type MIME raster (PNG/JPG/WEBP, sans SVG) et la taille (<= 2 Mo) puis génère l'aperçu local.
     */
    const handleFileSelect = (
        e: React.ChangeEvent<HTMLInputElement>,
        type: 'cachet' | 'signature',
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = [
            'image/png',
            'image/jpeg',
            'image/jpg',
            'image/webp',
        ];
        if (!allowedTypes.includes(file.type)) {
            toast.error(
                'Format non supporté. Utilisez PNG (recommandé sans fond), JPG ou WEBP.',
                {
                    position: 'top-right',
                },
            );
            e.target.value = '';
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            toast.error('Image trop volumineuse (taille maximale : 2 Mo).', {
                position: 'top-right',
            });
            e.target.value = '';
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        if (type === 'cachet') {
            setData((prev) => ({
                ...prev,
                cachet_file: file,
                remove_cachet: false,
            }));
            setCachetPreview(objectUrl);
        } else {
            setData((prev) => ({
                ...prev,
                signature_chef_file: file,
                remove_signature: false,
            }));
            setSignaturePreview(objectUrl);
        }
    };

    /**
     * Retire le cachet ou la signature de l'établissement (suppression effective à l'enregistrement).
     */
    const handleRemove = (type: 'cachet' | 'signature') => {
        if (type === 'cachet') {
            setData((prev) => ({
                ...prev,
                cachet_file: null,
                remove_cachet: true,
            }));
            setCachetPreview(null);
            if (cachetInputRef.current) cachetInputRef.current.value = '';
        } else {
            setData((prev) => ({
                ...prev,
                signature_chef_file: null,
                remove_signature: true,
            }));
            setSignaturePreview(null);
            if (signatureInputRef.current) signatureInputRef.current.value = '';
        }
    };

    /**
     * Rétablit la palette standard uniforme SYGES (Bleu ciel #008FD5 & Or #FACC15, opacité 45 %).
     */
    const handleResetStyle = () => {
        setData((prev) => ({
            ...prev,
            carte_couleur_bandeau: DEFAULT_CARTE_BANDEAU_COLOR,
            carte_couleur_frise: DEFAULT_CARTE_FRISE_COLOR,
            carte_cachet_opacite: DEFAULT_CARTE_CACHET_OPACITE,
        }));
    };

    /**
     * Enregistre la configuration multipart sur l'établissement cible.
     */
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(
            `/administration/eleves/cartes-scolaires/config-etablissement/${etablissement.id}`,
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `Configuration enregistrée pour « ${etablissement.nom} ».`,
                        {
                            position: 'top-right',
                            style: {
                                backgroundColor: '#10b981',
                                color: '#ffffff',
                                border: '1px solid #059669',
                            },
                        },
                    );
                    onOpenChange(false);
                },
                onError: () => {
                    toast.error(
                        'Veuillez vérifier les champs de configuration avant de réessayer.',
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto p-0 sm:max-w-5xl">
                <DialogHeader className="border-b border-slate-200 bg-slate-50/80 px-6 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                        <div>
                            <DialogTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                                <Stamp className="size-5 text-sky-600" />
                                Configurer la Carte Scolaire —{' '}
                                {etablissement.nom}
                            </DialogTitle>
                            <DialogDescription className="mt-0.5 text-xs">
                                Synchronisé avec la fiche de l’établissement.
                                Téléversez le cachet en filigrane, la signature
                                du chef d’établissement et ajustez les couleurs
                                en temps réel.
                            </DialogDescription>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            className="h-8 gap-1 text-xs text-sky-700"
                        >
                            <Link
                                href={`/administration/etablissements/${etablissement.id}/settings`}
                            >
                                <ExternalLink className="size-3.5" />
                                Paramètres complets
                            </Link>
                        </Button>
                    </div>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
                        {/* Colonne gauche : Uploads, Portée & Couleurs (7/12) */}
                        <div className="space-y-5 lg:col-span-7">
                            {/* Section 1 : Cachet & Signature */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                {/* Upload Cachet officiel */}
                                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-foreground flex items-center gap-1.5 text-xs font-bold">
                                            <Stamp className="size-3.5 text-sky-600" />
                                            Cachet officiel
                                        </span>
                                        {cachetPreview ? (
                                            <Badge
                                                className="border-emerald-200 bg-emerald-100 text-[10px] text-emerald-800"
                                                variant="outline"
                                            >
                                                Chargé
                                            </Badge>
                                        ) : (
                                            <Badge
                                                variant="outline"
                                                className="text-[10px] text-slate-500"
                                            >
                                                Absent
                                            </Badge>
                                        )}
                                    </div>

                                    <input
                                        ref={cachetInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/jpg,image/webp"
                                        className="hidden"
                                        onChange={(e) =>
                                            handleFileSelect(e, 'cachet')
                                        }
                                    />

                                    <div
                                        onClick={() =>
                                            cachetInputRef.current?.click()
                                        }
                                        style={
                                            cachetPreview
                                                ? CHECKERBOARD_STYLE
                                                : undefined
                                        }
                                        className="flex h-24 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-white p-2 transition-colors hover:border-sky-500"
                                    >
                                        {cachetPreview ? (
                                            <img
                                                src={cachetPreview}
                                                alt="Aperçu du cachet"
                                                className="max-h-full max-w-full object-contain"
                                                style={{
                                                    opacity:
                                                        data.carte_cachet_opacite /
                                                        100,
                                                }}
                                            />
                                        ) : (
                                            <div className="text-center text-slate-400">
                                                <UploadCloud className="mx-auto mb-1 size-5" />
                                                <span className="block text-[11px] font-medium">
                                                    Importer PNG sans fond
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                cachetInputRef.current?.click()
                                            }
                                            className="h-7 flex-1 cursor-pointer gap-1 text-[11px]"
                                        >
                                            <UploadCloud className="size-3" />
                                            {cachetPreview
                                                ? 'Remplacer'
                                                : 'Choisir'}
                                        </Button>
                                        {cachetPreview && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() =>
                                                    handleRemove('cachet')
                                                }
                                                className="h-7 cursor-pointer px-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                title="Supprimer le cachet"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        )}
                                    </div>

                                    {/* Slider opacité du filigrane */}
                                    <div className="space-y-1 pt-1">
                                        <div className="flex items-center justify-between text-[11px]">
                                            <span className="text-muted-foreground font-medium">
                                                Opacité filigrane
                                            </span>
                                            <span className="font-bold text-slate-800 tabular-nums">
                                                {data.carte_cachet_opacite}%
                                            </span>
                                        </div>
                                        <input
                                            type="range"
                                            min={15}
                                            max={90}
                                            step={5}
                                            value={data.carte_cachet_opacite}
                                            onChange={(e) =>
                                                setData(
                                                    'carte_cachet_opacite',
                                                    Number(e.target.value),
                                                )
                                            }
                                            className="h-1.5 w-full cursor-pointer accent-sky-600"
                                        />
                                    </div>
                                    {errors.cachet_file && (
                                        <p className="text-[11px] font-medium text-rose-600">
                                            {errors.cachet_file}
                                        </p>
                                    )}
                                </div>

                                {/* Upload Signature du Chef d'Établissement */}
                                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-foreground flex items-center gap-1.5 text-xs font-bold">
                                            <PenTool className="size-3.5 text-emerald-600" />
                                            Signature direction
                                        </span>
                                        {signaturePreview ? (
                                            <Badge
                                                className="border-emerald-200 bg-emerald-100 text-[10px] text-emerald-800"
                                                variant="outline"
                                            >
                                                Chargée
                                            </Badge>
                                        ) : (
                                            <Badge
                                                variant="outline"
                                                className="text-[10px] text-slate-500"
                                            >
                                                Absente
                                            </Badge>
                                        )}
                                    </div>

                                    <input
                                        ref={signatureInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/jpg,image/webp"
                                        className="hidden"
                                        onChange={(e) =>
                                            handleFileSelect(e, 'signature')
                                        }
                                    />

                                    <div
                                        onClick={() =>
                                            signatureInputRef.current?.click()
                                        }
                                        style={
                                            signaturePreview
                                                ? CHECKERBOARD_STYLE
                                                : undefined
                                        }
                                        className="flex h-24 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-white p-2 transition-colors hover:border-emerald-500"
                                    >
                                        {signaturePreview ? (
                                            <img
                                                src={signaturePreview}
                                                alt="Aperçu de la signature"
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        ) : (
                                            <div className="text-center text-slate-400">
                                                <UploadCloud className="mx-auto mb-1 size-5" />
                                                <span className="block text-[11px] font-medium">
                                                    Importer PNG sans fond
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                signatureInputRef.current?.click()
                                            }
                                            className="h-7 flex-1 cursor-pointer gap-1 text-[11px]"
                                        >
                                            <UploadCloud className="size-3" />
                                            {signaturePreview
                                                ? 'Remplacer'
                                                : 'Choisir'}
                                        </Button>
                                        {signaturePreview && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() =>
                                                    handleRemove('signature')
                                                }
                                                className="h-7 cursor-pointer px-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                title="Supprimer la signature"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        )}
                                    </div>

                                    <p className="text-muted-foreground pt-1 text-[10px] leading-snug">
                                        Signataire affiché :{' '}
                                        <span className="font-semibold text-slate-700">
                                            {etablissement.nom_chef_etablissement ||
                                                etablissement.titre_chef ||
                                                'Non renseigné'}
                                        </span>
                                    </p>
                                    {errors.signature_chef_file && (
                                        <p className="text-[11px] font-medium text-rose-600">
                                            {errors.signature_chef_file}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Section 2 : Portée d'application (Cartes vs États/Bulletins) */}
                            <div className="space-y-2.5">
                                <div className="text-foreground flex items-center gap-1.5 text-xs font-bold">
                                    <ShieldCheck className="size-4 text-emerald-600" />
                                    Portée d’affichage (Contrôle par type de
                                    document)
                                </div>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                    <ScopeToggleRow
                                        id="cfg-cachet-cartes"
                                        checked={data.afficher_cachet_cartes}
                                        onChange={(v) =>
                                            setData('afficher_cachet_cartes', v)
                                        }
                                        label="Cachet sur les cartes"
                                        badge="Recommandé"
                                        description="Appose le cachet en filigrane au recto des cartes scolaires."
                                    />
                                    <ScopeToggleRow
                                        id="cfg-sign-cartes"
                                        checked={data.afficher_signature_cartes}
                                        onChange={(v) =>
                                            setData(
                                                'afficher_signature_cartes',
                                                v,
                                            )
                                        }
                                        label="Signature sur les cartes"
                                        badge="Recommandé"
                                        description="Appose la signature au-dessus du nom du chef sur les cartes."
                                    />
                                    <ScopeToggleRow
                                        id="cfg-cachet-etats"
                                        checked={data.afficher_cachet_etats}
                                        onChange={(v) =>
                                            setData('afficher_cachet_etats', v)
                                        }
                                        label="Cachet sur états & bulletins"
                                        badge="OFF par défaut"
                                        description="Laisser désactivé pour tamponner manuellement les autres états."
                                    />
                                    <ScopeToggleRow
                                        id="cfg-sign-etats"
                                        checked={data.afficher_signature_etats}
                                        onChange={(v) =>
                                            setData(
                                                'afficher_signature_etats',
                                                v,
                                            )
                                        }
                                        label="Signature sur états & bulletins"
                                        badge="OFF par défaut"
                                        description="Laisser désactivé pour signer manuellement les autres documents."
                                    />
                                </div>
                            </div>

                            <Separator />

                            {/* Section 3 : Couleurs optionnelles du modèle uniforme */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-foreground flex items-center gap-1.5 text-xs font-bold">
                                        <Palette className="size-4 text-amber-600" />
                                        Couleurs de la carte (optionnel)
                                    </span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleResetStyle}
                                        className="h-7 cursor-pointer gap-1 text-[11px] text-slate-600"
                                    >
                                        <RotateCcw className="size-3" />
                                        Style par défaut
                                    </Button>
                                </div>

                                {/* Préréglages institutionnels rapides */}
                                <div className="flex flex-wrap gap-1.5">
                                    {CARTE_COLOR_PRESETS.map((preset) => {
                                        const isActive =
                                            data.carte_couleur_bandeau.toUpperCase() ===
                                                preset.bandeau &&
                                            data.carte_couleur_frise.toUpperCase() ===
                                                preset.frise;
                                        return (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                onClick={() =>
                                                    setData((prev) => ({
                                                        ...prev,
                                                        carte_couleur_bandeau:
                                                            preset.bandeau,
                                                        carte_couleur_frise:
                                                            preset.frise,
                                                    }))
                                                }
                                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                                                    isActive
                                                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                                                }`}
                                            >
                                                <span
                                                    className="size-2.5 rounded-full border border-white/60"
                                                    style={{
                                                        backgroundColor:
                                                            preset.bandeau,
                                                    }}
                                                />
                                                <span
                                                    className="-ml-1 size-2.5 rounded-full border border-white/60"
                                                    style={{
                                                        backgroundColor:
                                                            preset.frise,
                                                    }}
                                                />
                                                <span>{preset.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1">
                                        <Label
                                            htmlFor="cfg-color-bandeau"
                                            className="text-[11px] font-semibold"
                                        >
                                            Couleur du bandeau titre
                                        </Label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                id="cfg-color-bandeau"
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
                                                className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                                            />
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
                                                className="h-8 font-mono text-xs uppercase"
                                                placeholder="#008FD5"
                                            />
                                        </div>
                                        {errors.carte_couleur_bandeau && (
                                            <p className="text-[11px] text-rose-600">
                                                {errors.carte_couleur_bandeau}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label
                                            htmlFor="cfg-color-frise"
                                            className="text-[11px] font-semibold"
                                        >
                                            Couleur de la frise vague (et teinte
                                            fond)
                                        </Label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                id="cfg-color-frise"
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
                                                className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                                            />
                                            <Input
                                                value={data.carte_couleur_frise}
                                                onChange={(e) =>
                                                    setData(
                                                        'carte_couleur_frise',
                                                        e.target.value.toUpperCase(),
                                                    )
                                                }
                                                maxLength={7}
                                                className="h-8 font-mono text-xs uppercase"
                                                placeholder="#FACC15"
                                            />
                                        </div>
                                        {errors.carte_couleur_frise && (
                                            <p className="text-[11px] text-rose-600">
                                                {errors.carte_couleur_frise}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Colonne droite : Aperçu en direct miroir PDF (5/12) */}
                        <div className="flex flex-col justify-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 lg:col-span-5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-foreground text-xs font-bold">
                                    Aperçu en direct (fidèle au PDF)
                                </span>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        setPreviewSide(
                                            previewSide === 'recto'
                                                ? 'verso'
                                                : 'recto',
                                        )
                                    }
                                    className="h-7 cursor-pointer gap-1 bg-white text-[11px]"
                                >
                                    <RotateCw className="size-3 text-sky-600" />
                                    {previewSide === 'recto'
                                        ? 'Voir Verso'
                                        : 'Voir Recto'}
                                </Button>
                            </div>

                            <div className="py-2">
                                <CarteScolairePreview
                                    inscription={sampleInscription}
                                    etablissement={etablissement}
                                    side={previewSide}
                                    anneeNomFallback={anneeNomFallback}
                                    onClick={() =>
                                        setPreviewSide(
                                            previewSide === 'recto'
                                                ? 'verso'
                                                : 'recto',
                                        )
                                    }
                                    overrideConfig={{
                                        cachetUrl: cachetPreview,
                                        signatureUrl: signaturePreview,
                                        afficherCachetCartes:
                                            data.afficher_cachet_cartes,
                                        afficherSignatureCartes:
                                            data.afficher_signature_cartes,
                                        cachetOpacite:
                                            data.carte_cachet_opacite,
                                        couleurBandeau:
                                            data.carte_couleur_bandeau,
                                        couleurFrise: data.carte_couleur_frise,
                                    }}
                                />
                            </div>

                            <div className="text-muted-foreground space-y-1 rounded-lg border border-slate-200 bg-white p-3 text-[11px]">
                                <p className="font-semibold text-slate-700">
                                    Conseils pour un rendu optimal :
                                </p>
                                <p>
                                    • Utilisez un scan détouré au format{' '}
                                    <strong>PNG à fond transparent</strong> (≤ 2
                                    Mo).
                                </p>
                                <p>
                                    • Une opacité entre{' '}
                                    <strong>35 % et 55 %</strong> garde le nom
                                    de l’élève parfaitement lisible.
                                </p>
                                <p>
                                    • Le fond crème/pastel derrière les champs
                                    s’adapte automatiquement à la couleur de la
                                    frise.
                                </p>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="gap-2 border-t border-slate-200 bg-slate-50/70 px-6 py-3.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenChange(false)}
                            className="cursor-pointer text-xs"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={processing}
                            className="cursor-pointer gap-1.5 bg-sky-600 text-xs text-white hover:bg-sky-700"
                        >
                            <Save className="size-3.5" />
                            {processing
                                ? 'Enregistrement...'
                                : 'Enregistrer la configuration'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
