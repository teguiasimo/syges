import { useForm } from '@inertiajs/react';
import { BookOpen, Check, Plus, PlusCircle } from 'lucide-react';
import React, { useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { SearchableSelect } from '@/components/ui/searchable-select';
import type { Departement, Personnel } from '@/types/personnel';

/**
 * Propriétés attendues par la modale de création / modification d'un département pédagogique.
 */
interface DepartementModalProps {
    /** Département en cours d'édition (null si création) */
    departement: Departement | null;
    /** Indique si la modale est ouverte */
    isOpen: boolean;
    /** Callback de fermeture */
    onClose: () => void;
    /** Liste des membres du personnel pouvant être désignés chef de département */
    personnels: Personnel[];
}

/**
 * Modale de gestion des départements pédagogiques (Sections Gesco 8.1, 8.2).
 * Permet la création et l'édition rapide d'une discipline/département sans champ description superflu.
 * Intègre un bouton "+ Nouveau" pour enchaîner les créations de départements sans fermer la modale,
 * et utilise SearchableSelect pour éliminer tout débordement causé par les noms longs des chefs.
 */
export function DepartementModal({
    departement,
    isOpen,
    onClose,
    personnels,
}: DepartementModalProps) {
    const isEditing = !!departement;

    /**
     * Formulaire Inertia pour la gestion du département.
     */
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            nom: '',
            code: '',
            chef_departement_id: '' as string | number,
            is_active: true,
        });

    /**
     * Synchronise le formulaire lors de l'ouverture ou du changement de département sélectionné.
     */
    useEffect(() => {
        if (departement) {
            setData({
                nom: departement.nom,
                code: departement.code || '',
                chef_departement_id: departement.chef_departement_id || '',
                is_active: departement.is_active,
            });
            clearErrors();
        } else {
            reset();
            clearErrors();
        }
    }, [departement, isOpen]);

    /**
     * Traitement de l'enregistrement avec option de conservation de la modale ouverte.
     *
     * @param {boolean} keepOpen Indique s'il faut réinitialiser le formulaire pour ajouter le département suivant sans fermer la modale.
     */
    const handleSave = (keepOpen: boolean = false) => {
        if (isEditing) {
            put(`/administration/personnels/departements/${departement.id}`, {
                onSuccess: () => {
                    toast.success('Département mis à jour !', {
                        description: `Le département ${data.nom} a été modifié avec succès.`,
                        position: 'top-right',
                        className:
                            'bg-emerald-600 text-white border-emerald-700',
                    });
                    onClose();
                },
                onError: () => {
                    toast.error('Erreur lors de la modification', {
                        description:
                            'Veuillez vérifier les informations du formulaire.',
                        position: 'top-right',
                    });
                },
            });
        } else {
            post('/administration/personnels/departements', {
                onSuccess: () => {
                    toast.success('Département créé avec succès !', {
                        description: `Le département ${data.nom} a été ajouté.`,
                        position: 'top-right',
                        className:
                            'bg-emerald-600 text-white border-emerald-700',
                    });
                    reset();
                    clearErrors();
                    if (!keepOpen) {
                        onClose();
                    }
                },
                onError: () => {
                    toast.error('Erreur lors de la création', {
                        description: 'Veuillez vérifier les champs renseignés.',
                        position: 'top-right',
                    });
                },
            });
        }
    };

    /**
     * Soumission classique du formulaire.
     */
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleSave(false);
    };

    // Filtrer les enseignants pour suggérer les chefs de département
    const eligibleChefs = personnels.filter(
        (p) => p.is_enseignant || p.fonction_principale === 'Enseignant',
    );

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto p-4 sm:max-w-lg sm:p-6">
                <DialogHeader className="border-b pb-4">
                    <DialogTitle className="text-foreground flex items-center gap-2 text-lg font-bold">
                        <div className="shrink-0 rounded-lg border border-teal-200 bg-teal-50 p-2 text-teal-600">
                            <BookOpen className="size-4" />
                        </div>
                        <span>
                            {isEditing
                                ? `Modifier : ${departement.nom}`
                                : 'Nouveau Département Pédagogique'}
                        </span>
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground mt-1 text-xs">
                        Les départements regroupent les enseignants par
                        discipline (Mathématiques, Lettres, Sciences, etc.).
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {/* Nom du département */}
                    <div>
                        <Label
                            htmlFor="dep_nom"
                            className="text-xs font-semibold"
                        >
                            Nom du département{' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                            id="dep_nom"
                            required
                            value={data.nom}
                            onChange={(e) => setData('nom', e.target.value)}
                            placeholder="ex: Mathématiques"
                            className="mt-1 h-9 text-sm"
                        />
                        {errors.nom && (
                            <p className="mt-1 text-xs text-rose-500">
                                {errors.nom}
                            </p>
                        )}
                    </div>

                    {/* Code et Statut actif regroupés harmonieusement */}
                    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                        <div>
                            <Label
                                htmlFor="dep_code"
                                className="text-xs font-semibold"
                            >
                                Code / Sigle court
                            </Label>
                            <Input
                                id="dep_code"
                                value={data.code}
                                onChange={(e) =>
                                    setData(
                                        'code',
                                        e.target.value.toUpperCase(),
                                    )
                                }
                                placeholder="ex: DPT-MATH"
                                className="mt-1 h-9 font-mono text-sm"
                            />
                            {errors.code && (
                                <p className="mt-1 text-xs text-rose-500">
                                    {errors.code}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-2 pt-4 sm:pt-5">
                            <Checkbox
                                id="dep_is_active"
                                checked={data.is_active}
                                onCheckedChange={(checked) =>
                                    setData('is_active', !!checked)
                                }
                            />
                            <Label
                                htmlFor="dep_is_active"
                                className="cursor-pointer text-xs font-medium"
                            >
                                Département actif
                            </Label>
                        </div>
                    </div>

                    {/* Chef de Département avec champ de recherche et protection contre les débordements */}
                    <div className="w-full min-w-0">
                        <Label
                            htmlFor="dep_chef"
                            className="text-xs font-semibold"
                        >
                            Chef de Département (Optionnel)
                        </Label>
                        <div className="mt-1 w-full min-w-0">
                            <SearchableSelect
                                id="dep_chef"
                                options={[
                                    {
                                        value: '',
                                        label: 'Aucun chef désigné',
                                        group: 'Général',
                                    },
                                    ...eligibleChefs.map((p) => ({
                                        value: String(p.id),
                                        label: `${p.nom} ${p.prenom || ''} (${p.matricule})`,
                                        group: 'Enseignants éligibles',
                                    })),
                                ]}
                                value={
                                    data.chef_departement_id
                                        ? String(data.chef_departement_id)
                                        : ''
                                }
                                onValueChange={(val) =>
                                    setData(
                                        'chef_departement_id',
                                        val ? Number(val) : '',
                                    )
                                }
                                placeholder="Aucun chef désigné"
                                searchPlaceholder="Rechercher un enseignant ou matricule..."
                                className="h-9 w-full text-xs"
                            />
                        </div>
                        {errors.chef_departement_id && (
                            <p className="mt-1 text-xs text-rose-500">
                                {errors.chef_departement_id}
                            </p>
                        )}
                    </div>

                    {/* Pied de dialogue responsive */}
                    <DialogFooter className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="w-full cursor-pointer text-xs sm:w-auto"
                        >
                            Annuler
                        </Button>

                        {!isEditing && (
                            <Button
                                type="button"
                                variant="outline"
                                disabled={processing}
                                onClick={() => handleSave(true)}
                                className="w-full cursor-pointer border-teal-500/50 text-xs font-medium text-teal-700 hover:bg-teal-50 sm:w-auto"
                            >
                                <PlusCircle className="mr-1.5 size-4 text-teal-600" />
                                + Nouveau
                            </Button>
                        )}

                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full cursor-pointer bg-teal-600 text-xs font-semibold text-white hover:bg-teal-700 sm:w-auto"
                        >
                            {isEditing ? (
                                <Check className="mr-1.5 size-4" />
                            ) : (
                                <Plus className="mr-1.5 size-4" />
                            )}
                            {processing
                                ? 'Enregistrement...'
                                : isEditing
                                  ? 'Mettre à jour'
                                  : 'Créer le département'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
