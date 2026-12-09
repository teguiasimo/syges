import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    SearchableSelect,
    type SearchableOption,
} from '@/components/ui/searchable-select';
import { Printer, FileText, School, Calendar } from 'lucide-react';

interface ImprimerListesModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    classes: Array<{
        id: number;
        nom: string;
        niveauId?: number;
        niveauNom?: string;
    }>;
    niveaux: Array<{ id: number; nom: string; code?: string }>;
    selectedClasseId?: string;
    selectedAnneeId: number;
    selectedEtabId?: string;
}

/**
 * Types de documents officiels générables depuis la modale d'impression des listes d'élèves.
 */
type DocumentType =
    | 'definitive'
    | 'provisoire'
    | 'fiche_appel'
    | 'fiche_appel_journaliere';

/**
 * Modale intuitive de génération et d'impression des états et listes administratives officielles.
 *
 * Permet d'éditer au choix :
 * - La liste définitive ou provisoire d'une classe ciblée.
 * - La liste consolidée de tous les élèves d'un niveau complet.
 * - La fiche d'appel journalière (Lundi–Vendredi) ou la fiche d'appel horaire (8 séances/jour).
 * - Le répertoire officiel récapitulatif des classes de l'établissement.
 *
 * @param {ImprimerListesModalProps} props
 * @returns {JSX.Element}
 */
export function ImprimerListesModal({
    open,
    onOpenChange,
    classes,
    niveaux,
    selectedClasseId,
    selectedAnneeId,
    selectedEtabId,
}: ImprimerListesModalProps) {
    const [scope, setScope] = useState<'classe' | 'niveau' | 'repertoire'>(
        'classe',
    );
    const [targetClasse, setTargetClasse] = useState<string>(
        selectedClasseId || (classes[0]?.id ? String(classes[0].id) : ''),
    );
    const [targetNiveau, setTargetNiveau] = useState<string>(
        niveaux[0]?.id ? String(niveaux[0].id) : '',
    );
    const [documentType, setDocumentType] =
        useState<DocumentType>('definitive');

    // Synchroniser avec la classe active si sélectionnée
    useEffect(() => {
        if (selectedClasseId) {
            setTargetClasse(selectedClasseId);
            setScope('classe');
        }
    }, [selectedClasseId]);

    // Réinitialiser sur Liste Définitive si l'utilisateur bascule vers « Par Niveau » alors qu'une fiche d'appel était sélectionnée
    useEffect(() => {
        if (
            scope === 'niveau' &&
            (documentType === 'fiche_appel' ||
                documentType === 'fiche_appel_journaliere')
        ) {
            setDocumentType('definitive');
        }
    }, [scope, documentType]);

    // Formatage des options de classe pour SearchableSelect
    const classeOptions: SearchableOption[] = classes.map((cls) => ({
        value: String(cls.id),
        label: cls.niveauNom ? `${cls.nom} (${cls.niveauNom})` : cls.nom,
        group: cls.niveauNom,
    }));

    /**
     * Déclenche la génération du PDF dans un nouvel onglet navigateur.
     */
    const handlePrint = () => {
        let url = '';

        if (scope === 'classe') {
            if (!targetClasse) return;
            if (documentType === 'fiche_appel_journaliere') {
                url = `/administration/documents/fiche-appel/${targetClasse}?annee_id=${selectedAnneeId}&mode=journaliere`;
            } else if (documentType === 'fiche_appel') {
                url = `/administration/documents/fiche-appel/${targetClasse}?annee_id=${selectedAnneeId}&mode=horaire`;
            } else {
                url = `/administration/documents/liste-eleves/${targetClasse}?type=${documentType}&annee_id=${selectedAnneeId}`;
            }
        } else if (scope === 'niveau') {
            if (!targetNiveau) return;
            url = `/administration/documents/liste-eleves-niveau/${targetNiveau}?type=${documentType}&annee_id=${selectedAnneeId}${selectedEtabId ? `&etablissement_id=${selectedEtabId}` : ''}`;
        } else if (scope === 'repertoire') {
            const etabParam = selectedEtabId
                ? `&etablissement_id=${selectedEtabId}`
                : '';
            url = `/administration/documents/liste-classes?annee_id=${selectedAnneeId}${etabParam}`;
        }

        if (url) {
            window.open(url, '_blank');
            onOpenChange(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-800 sm:text-lg">
                        <Printer className="size-5 shrink-0 text-teal-600" />
                        <span>Imprimer les Listes &amp; Fiches d'Élèves</span>
                    </DialogTitle>
                    <DialogDescription>
                        Édition des états officiels au format PDF certifié.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2 text-xs">
                    {/* Périmètre d'impression */}
                    <div className="space-y-2">
                        <Label className="text-foreground text-xs font-semibold">
                            1. Périmètre du document
                        </Label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <button
                                type="button"
                                onClick={() => setScope('classe')}
                                className={`flex cursor-pointer flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all ${
                                    scope === 'classe'
                                        ? 'border-teal-600 bg-teal-50/60 font-semibold text-teal-900 shadow-2xs'
                                        : 'border-border hover:bg-muted/50 text-muted-foreground'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`flex size-3.5 items-center justify-center rounded-full border ${scope === 'classe' ? 'border-teal-600 bg-teal-600' : 'border-muted-foreground/50'}`}
                                    >
                                        {scope === 'classe' && (
                                            <span className="size-1.5 rounded-full bg-white" />
                                        )}
                                    </span>
                                    <span className="text-foreground text-xs font-bold">
                                        Par Classe
                                    </span>
                                </div>
                                <span className="text-muted-foreground ml-5 text-[11px] font-normal">
                                    Ex: 6ème A, 3e ALL...
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setScope('niveau')}
                                className={`flex cursor-pointer flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all ${
                                    scope === 'niveau'
                                        ? 'border-teal-600 bg-teal-50/60 font-semibold text-teal-900 shadow-2xs'
                                        : 'border-border hover:bg-muted/50 text-muted-foreground'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`flex size-3.5 items-center justify-center rounded-full border ${scope === 'niveau' ? 'border-teal-600 bg-teal-600' : 'border-muted-foreground/50'}`}
                                    >
                                        {scope === 'niveau' && (
                                            <span className="size-1.5 rounded-full bg-white" />
                                        )}
                                    </span>
                                    <span className="text-foreground text-xs font-bold">
                                        Par Niveau
                                    </span>
                                </div>
                                <span className="text-muted-foreground ml-5 text-[11px] font-normal">
                                    Ex: Tout le niveau 3e, 6e...
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setScope('repertoire')}
                                className={`flex cursor-pointer flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all ${
                                    scope === 'repertoire'
                                        ? 'border-teal-600 bg-teal-50/60 font-semibold text-teal-900 shadow-2xs'
                                        : 'border-border hover:bg-muted/50 text-muted-foreground'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`flex size-3.5 items-center justify-center rounded-full border ${scope === 'repertoire' ? 'border-teal-600 bg-teal-600' : 'border-muted-foreground/50'}`}
                                    >
                                        {scope === 'repertoire' && (
                                            <span className="size-1.5 rounded-full bg-white" />
                                        )}
                                    </span>
                                    <span className="text-foreground text-xs font-bold">
                                        Répertoire
                                    </span>
                                </div>
                                <span className="text-muted-foreground ml-5 text-[11px] font-normal">
                                    Toutes les classes de l'école
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Sélection de la cible selon le périmètre */}
                    {scope === 'classe' && (
                        <div className="bg-muted/40 border-border/70 space-y-1.5 rounded-lg border p-3">
                            <Label
                                htmlFor="classe-select"
                                className="text-xs font-semibold"
                            >
                                Classe à imprimer{' '}
                                <span className="text-rose-500">*</span>
                            </Label>
                            <SearchableSelect
                                value={targetClasse}
                                onValueChange={setTargetClasse}
                                options={classeOptions}
                                placeholder="Choisir une classe..."
                                searchPlaceholder="Rechercher une classe..."
                                className="bg-background h-9 w-full"
                            />
                        </div>
                    )}

                    {scope === 'niveau' && (
                        <div className="bg-muted/40 border-border/70 space-y-1.5 rounded-lg border p-3">
                            <Label
                                htmlFor="niveau-select"
                                className="text-xs font-semibold"
                            >
                                Niveau scolaire à imprimer{' '}
                                <span className="text-rose-500">*</span>
                            </Label>
                            <Select
                                value={targetNiveau}
                                onValueChange={setTargetNiveau}
                            >
                                <SelectTrigger
                                    id="niveau-select"
                                    className="bg-background h-9 w-full"
                                >
                                    <SelectValue placeholder="Choisir un niveau (ex: 6e, 5e, 3e...)" />
                                </SelectTrigger>
                                <SelectContent>
                                    {niveaux.map((n) => (
                                        <SelectItem
                                            key={n.id}
                                            value={String(n.id)}
                                            className="text-xs"
                                        >
                                            {n.nom}{' '}
                                            {n.code ? `(${n.code})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    {scope === 'repertoire' && (
                        <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3 text-xs text-teal-800">
                            <p className="mb-1 flex items-center gap-1.5 font-semibold">
                                <School className="size-4 text-teal-600" />
                                Tableau Récapitulatif Global
                            </p>
                            <p className="text-muted-foreground text-[11px] leading-relaxed">
                                Génère la liste officielle complète de toutes
                                les classes de l'établissement avec effectifs
                                globaux, quotas filles/garçons et assignation
                                des professeurs principaux.
                            </p>
                        </div>
                    )}

                    {/* Type de document pour les options classe ou niveau */}
                    {scope !== 'repertoire' && (
                        <div className="space-y-2">
                            <Label className="text-foreground text-xs font-semibold">
                                2. Type d'état imprimable
                            </Label>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        setDocumentType('definitive')
                                    }
                                    className={`h-auto cursor-pointer justify-start p-2.5 text-left transition-all ${
                                        documentType === 'definitive'
                                            ? 'border-emerald-600 bg-emerald-50/60 font-semibold text-emerald-950 shadow-2xs'
                                            : 'hover:bg-muted/50 text-muted-foreground'
                                    }`}
                                >
                                    <div className="flex items-start gap-2">
                                        <FileText className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                                        <div>
                                            <div className="text-foreground text-xs font-bold">
                                                Liste Définitive
                                            </div>
                                            <div className="text-muted-foreground text-[11px] font-normal">
                                                Inscriptions confirmées &
                                                validées
                                            </div>
                                        </div>
                                    </div>
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        setDocumentType('provisoire')
                                    }
                                    className={`h-auto cursor-pointer justify-start p-2.5 text-left transition-all ${
                                        documentType === 'provisoire'
                                            ? 'border-amber-600 bg-amber-50/60 font-semibold text-amber-950 shadow-2xs'
                                            : 'hover:bg-muted/50 text-muted-foreground'
                                    }`}
                                >
                                    <div className="flex items-start gap-2">
                                        <FileText className="mt-0.5 size-4 shrink-0 text-amber-600" />
                                        <div>
                                            <div className="text-foreground text-xs font-bold">
                                                Liste Provisoire
                                            </div>
                                            <div className="text-muted-foreground text-[11px] font-normal">
                                                Tous statuts (y compris en
                                                attente)
                                            </div>
                                        </div>
                                    </div>
                                </Button>

                                {scope === 'classe' && (
                                    <>
                                        {/* Modèle 1 : Fiche d'Appel Journalière sans créneaux horaires (Lundi -> Vendredi) */}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() =>
                                                setDocumentType(
                                                    'fiche_appel_journaliere',
                                                )
                                            }
                                            className={`h-auto cursor-pointer justify-start p-2.5 text-left transition-all ${
                                                documentType ===
                                                'fiche_appel_journaliere'
                                                    ? 'border-teal-600 bg-teal-50/60 font-semibold text-teal-950 shadow-2xs'
                                                    : 'hover:bg-muted/50 text-muted-foreground'
                                            }`}
                                        >
                                            <div className="flex items-start gap-2">
                                                <Calendar className="mt-0.5 size-4 shrink-0 text-teal-600" />
                                                <div>
                                                    <div className="text-foreground text-xs font-bold">
                                                        Fiche d'Appel
                                                        Journalière
                                                    </div>
                                                    <div className="text-muted-foreground text-[11px] font-normal">
                                                        Lundi à Vendredi (1 case
                                                        / jour, 1 semaine /
                                                        page)
                                                    </div>
                                                </div>
                                            </div>
                                        </Button>

                                        {/* Modèle 2 : Fiche d'Appel Horaire existante à 8 créneaux */}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() =>
                                                setDocumentType('fiche_appel')
                                            }
                                            className={`h-auto cursor-pointer justify-start p-2.5 text-left transition-all ${
                                                documentType === 'fiche_appel'
                                                    ? 'border-sky-600 bg-sky-50/60 font-semibold text-sky-950 shadow-2xs'
                                                    : 'hover:bg-muted/50 text-muted-foreground'
                                            }`}
                                        >
                                            <div className="flex items-start gap-2">
                                                <Calendar className="mt-0.5 size-4 shrink-0 text-sky-600" />
                                                <div>
                                                    <div className="text-foreground text-xs font-bold">
                                                        Fiche d'Appel Horaire
                                                    </div>
                                                    <div className="text-muted-foreground text-[11px] font-normal">
                                                        Grille détaillée (8
                                                        créneaux horaires /
                                                        jour)
                                                    </div>
                                                </div>
                                            </div>
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="gap-2 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Annuler
                    </Button>
                    <Button
                        type="button"
                        onClick={handlePrint}
                        disabled={
                            (scope === 'classe' && !targetClasse) ||
                            (scope === 'niveau' && !targetNiveau)
                        }
                        className="gap-1.5 bg-teal-600 font-semibold text-white hover:bg-teal-700"
                    >
                        <Printer className="size-4" />
                        <span>Télécharger le PDF</span>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
