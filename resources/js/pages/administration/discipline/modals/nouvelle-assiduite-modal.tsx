import React from 'react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
    TypeEvenementAssiduite,
    StatutJustification,
} from '@/types/discipline';
import { UserX, CheckCircle2 } from 'lucide-react';
import { formatDateForInput } from '@/lib/utils';

interface NouvelleAssiduiteModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    inscriptions: any[];
    matieres: { id: number; nom: string }[];
    periodeId: number;
}

/**
 * Modale de signalement d'une absence ou d'un retard horodaté (Gesco V1.1 - Module 12.1).
 *
 * @param {NouvelleAssiduiteModalProps} props
 * @returns {JSX.Element}
 */
export default function NouvelleAssiduiteModal({
    open,
    onOpenChange,
    inscriptions,
    matieres,
    periodeId,
}: NouvelleAssiduiteModalProps) {
    const today = formatDateForInput(new Date().toISOString());

    const { data, setData, post, processing, reset, errors, transform } =
        useForm({
            inscription_id: '',
            periode_id: periodeId,
            type_evenement: 'absence' as TypeEvenementAssiduite,
            date_evenement: today,
            nombre_heures: '1',
            matiere_id: '',
            statut_justification: 'non_justifiee' as StatutJustification,
            motif_justification: '',
        });

    // Options formatées pour les sélecteurs avec recherche (élèves et matières)
    const inscriptionOptions = React.useMemo(
        () =>
            inscriptions.map((i) => ({
                value: String(i.id),
                label: [i.eleve?.nom, i.eleve?.prenom]
                    .filter(Boolean)
                    .join(' '),
                group: i.classe?.nom || 'Élèves',
                description: `${i.eleve?.matricule || 'N/A'} • ${i.classe?.nom || 'Sans classe'}`,
            })),
        [inscriptions],
    );

    const matiereOptions = React.useMemo(
        () => [
            { value: '', label: 'Toutes ou hors cours' },
            ...matieres.map((m) => ({
                value: String(m.id),
                label: m.nom,
            })),
        ],
        [matieres],
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!data.inscription_id) {
            toast.error('Veuillez sélectionner un élève concerné.', {
                position: 'top-right',
            });
            return;
        }

        transform((formValues) => ({
            ...formValues,
            periode_id: periodeId,
            nombre_heures: Number(formValues.nombre_heures),
            matiere_id: formValues.matiere_id
                ? Number(formValues.matiere_id)
                : null,
            motif_justification: formValues.motif_justification || null,
        }));

        post('/administration/discipline/assiduites', {
            onSuccess: () => {
                toast.success(
                    'Événement d’assiduité enregistré. Synthèse du bulletin actualisée.',
                    {
                        position: 'top-right',
                        className:
                            'bg-emerald-600 text-white border-emerald-700',
                    },
                );
                reset();
                onOpenChange(false);
            },
            onError: (err) => {
                toast.error(
                    err.error ||
                        'Erreur lors de l’enregistrement de l’assiduité.',
                    {
                        position: 'top-right',
                    },
                );
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto p-4 sm:max-w-md sm:p-6">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-800">
                        <UserX className="h-5 w-5 shrink-0 text-rose-600" />
                        <span>Signaler une Absence ou un Retard</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs sm:text-sm">
                        Enregistrement quotidien répercuté automatiquement sur
                        le bulletin scolaire.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Élève avec recherche instantanée par nom, matricule ou classe */}
                    <div className="min-w-0 space-y-1">
                        <Label
                            htmlFor="inscr_select"
                            className="text-xs sm:text-sm"
                        >
                            Élève concerné{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <SearchableSelect
                            id="inscr_select"
                            options={inscriptionOptions}
                            value={data.inscription_id}
                            onValueChange={(val) =>
                                setData('inscription_id', val)
                            }
                            placeholder="Choisir un élève..."
                            searchPlaceholder="Tapez un nom, matricule ou classe..."
                            emptyMessage="Aucun élève trouvé pour"
                        />
                        {errors.inscription_id && (
                            <p className="text-xs text-red-500">
                                {errors.inscription_id}
                            </p>
                        )}
                    </div>

                    {/* Type & Date */}
                    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                        <div className="min-w-0 space-y-1">
                            <Label
                                htmlFor="type_evenement"
                                className="text-xs sm:text-sm"
                            >
                                Nature de l'événement
                            </Label>
                            <Select
                                value={data.type_evenement}
                                onValueChange={(val: TypeEvenementAssiduite) =>
                                    setData('type_evenement', val)
                                }
                            >
                                <SelectTrigger
                                    id="type_evenement"
                                    className="w-full"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="absence">
                                        Absence
                                    </SelectItem>
                                    <SelectItem value="retard">
                                        Retard
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="min-w-0 space-y-1">
                            <Label
                                htmlFor="date_evenement"
                                className="text-xs sm:text-sm"
                            >
                                Date de l'événement{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="date_evenement"
                                type="date"
                                value={data.date_evenement}
                                onChange={(e) =>
                                    setData('date_evenement', e.target.value)
                                }
                                required
                                className="w-full"
                            />
                        </div>
                    </div>

                    {/* Nombre d'heures & Matière */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="min-w-0 space-y-1 sm:col-span-1">
                            <Label
                                htmlFor="nombre_heures"
                                className="text-xs sm:text-sm"
                            >
                                Heures (h)
                            </Label>
                            <Input
                                id="nombre_heures"
                                type="number"
                                step="0.5"
                                min="0.5"
                                max="12"
                                value={data.nombre_heures}
                                onChange={(e) =>
                                    setData('nombre_heures', e.target.value)
                                }
                                required
                                className="w-full"
                            />
                        </div>

                        <div className="min-w-0 space-y-1 sm:col-span-2">
                            <Label
                                htmlFor="matiere_select"
                                className="text-xs sm:text-sm"
                            >
                                Matière concernée (optionnel)
                            </Label>
                            <SearchableSelect
                                id="matiere_select"
                                options={matiereOptions}
                                value={data.matiere_id}
                                onValueChange={(val) =>
                                    setData('matiere_id', val)
                                }
                                placeholder="Toutes ou hors cours"
                                searchPlaceholder="Rechercher une matière..."
                                emptyMessage="Aucune matière trouvée pour"
                            />
                        </div>
                    </div>

                    {/* Statut de justification */}
                    <div className="space-y-1">
                        <Label
                            htmlFor="statut_justif"
                            className="text-xs sm:text-sm"
                        >
                            Statut initial
                        </Label>
                        <Select
                            value={data.statut_justification}
                            onValueChange={(val: StatutJustification) =>
                                setData('statut_justification', val)
                            }
                        >
                            <SelectTrigger
                                id="statut_justif"
                                className="w-full"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="non_justifiee">
                                    Non justifiée (Compte pour déchéance)
                                </SelectItem>
                                <SelectItem value="justifiee">
                                    Justifiée (Certificat médical / Mot)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Motif éventuel */}
                    <div className="space-y-1">
                        <Label
                            htmlFor="motif_justif"
                            className="text-xs sm:text-sm"
                        >
                            Motif / Justification
                        </Label>
                        <Textarea
                            id="motif_justif"
                            rows={2}
                            placeholder="Motif fourni ou circonstances de l'absence..."
                            value={data.motif_justification}
                            onChange={(e) =>
                                setData('motif_justification', e.target.value)
                            }
                            className="w-full text-xs sm:text-sm"
                        />
                    </div>

                    <DialogFooter className="flex flex-col-reverse gap-2 pt-3 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="w-full sm:w-auto"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing || !data.inscription_id}
                            className="flex w-full items-center justify-center gap-1 bg-rose-600 text-white hover:bg-rose-700 sm:w-auto"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            {processing
                                ? 'Enregistrement...'
                                : 'Valider le Signalement'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
