import React, { useState, useEffect } from 'react';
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
    CompteFinancierEleve,
    FormatImpressionRecu,
    ModePaiement,
    TypeFrais,
    FraisScolaire,
    buildReceiptPrintUrl,
    getPreferredReceiptFormat,
    setPreferredReceiptFormat,
} from '@/types/finance';
import { formatDateForInput } from '@/lib/utils';
import { Plus, Trash2, CheckCircle2, DollarSign } from 'lucide-react';

interface NouveauVersementModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    comptes: CompteFinancierEleve[];
    typesFrais: TypeFrais[];
    tarifs: FraisScolaire[];
    preselectedCompteId?: number | null;
}

interface VentilationItem {
    type_frais_id: number | null;
    frais_scolaire_id: number | null;
    libelle: string;
    montant: number;
}

/**
 * Modale de saisie d'un nouvel encaissement physique au guichet de caisse (Module 11.2).
 * Permet la sélection de l'élève, la saisie du mode de règlement et la ventilation fine des frais.
 *
 * @param {NouveauVersementModalProps} props
 * @returns {JSX.Element}
 */
export default function NouveauVersementModal({
    open,
    onOpenChange,
    comptes,
    typesFrais: _typesFrais,
    tarifs: _tarifs,
    preselectedCompteId,
}: NouveauVersementModalProps) {
    const [selectedCompteId, setSelectedCompteId] = useState<string>(
        preselectedCompteId ? String(preselectedCompteId) : '',
    );
    const [receiptFormat, setReceiptFormat] = useState<FormatImpressionRecu>(
        () => getPreferredReceiptFormat(),
    );
    const [ventilations, setVentilations] = useState<VentilationItem[]>([
        {
            type_frais_id: null,
            frais_scolaire_id: null,
            libelle: 'Scolarité Tranche 1',
            montant: 0,
        },
    ]);

    const aujourdhuiIso = formatDateForInput(new Date());

    const { data, setData, post, processing, errors, reset, transform } =
        useForm({
            compte_financier_id: '',
            montant_total: '',
            date_versement: aujourdhuiIso,
            mode_paiement: 'especes' as ModePaiement,
            reference_paiement: '',
            payeur_nom: '',
            payeur_telephone: '',
            personnel_id: '',
            observations: '',
            ventilations: [] as VentilationItem[],
        });

    // Synchronisation lors de l'ouverture avec un compte présélectionné
    useEffect(() => {
        if (preselectedCompteId) {
            setSelectedCompteId(String(preselectedCompteId));
            setData('compte_financier_id', String(preselectedCompteId));
        }
    }, [preselectedCompteId]);

    const activeCompte = comptes.find((c) => String(c.id) === selectedCompteId);
    const soldeRestantCompte = activeCompte
        ? Number(activeCompte.solde_restant || 0)
        : 0;
    const totalSaisi = Number(data.montant_total || 0);
    const depasseSoldeRestant = Boolean(
        activeCompte && totalSaisi > soldeRestantCompte + 0.01,
    );

    // Mettre à jour le montant d'une ligne de ventilation
    const updateVentilation = (
        index: number,
        field: keyof VentilationItem,
        value: any,
    ) => {
        const updated = [...ventilations];
        updated[index] = { ...updated[index], [field]: value };
        setVentilations(updated);

        // Recalcul de la somme globale
        const total = updated.reduce(
            (sum, item) => sum + (Number(item.montant) || 0),
            0,
        );
        setData('montant_total', total > 0 ? String(total) : '');
    };

    // Ajouter une ligne de ventilation
    const addVentilation = () => {
        setVentilations([
            ...ventilations,
            {
                type_frais_id: null,
                frais_scolaire_id: null,
                libelle: 'Frais APEE / Divers',
                montant: 0,
            },
        ]);
    };

    // Supprimer une ligne de ventilation
    const removeVentilation = (index: number) => {
        if (ventilations.length <= 1) return;
        const updated = ventilations.filter((_, i) => i !== index);
        setVentilations(updated);
        const total = updated.reduce(
            (sum, item) => sum + (Number(item.montant) || 0),
            0,
        );
        setData('montant_total', total > 0 ? String(total) : '');
    };

    // Liste d'options formatée pour la recherche instantanée d'élève par nom, matricule ou classe
    const compteOptions = React.useMemo(
        () =>
            comptes.map((c) => ({
                value: String(c.id),
                label: `${[c.eleve?.nom, c.eleve?.prenom].filter(Boolean).join(' ')} (${c.eleve?.matricule || 'N/A'})`,
                group: c.inscription?.classe?.nom || 'Élèves',
                description: `${c.inscription?.classe?.nom ?? 'Classe N/A'} • Reste dû : ${Number(c.solde_restant).toLocaleString('fr-FR')} FCFA`,
            })),
        [comptes],
    );

    // Soumission du versement
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedCompteId) {
            toast.error('Veuillez sélectionner un élève bénéficiaire.', {
                position: 'top-right',
            });
            return;
        }

        if (activeCompte && soldeRestantCompte <= 0) {
            toast.error(
                'Ce compte élève est déjà totalement soldé (Reste à payer : 0 FCFA).',
                {
                    position: 'top-right',
                },
            );
            return;
        }

        if (depasseSoldeRestant) {
            toast.error(
                `Le montant du versement (${totalSaisi.toLocaleString('fr-FR')} FCFA) doit être inférieur ou égal au reste à payer (${soldeRestantCompte.toLocaleString('fr-FR')} FCFA).`,
                { position: 'top-right' },
            );
            return;
        }

        const payloadVentilations = ventilations.map((v) => ({
            ...v,
            montant: Number(v.montant),
        }));

        transform((formValues) => ({
            ...formValues,
            compte_financier_id: selectedCompteId,
            ventilations: payloadVentilations,
        }));

        post('/administration/finances/versements', {
            onSuccess: (page: any) => {
                toast.success(
                    'Versement enregistré avec succès ! Reçu officiel généré.',
                    {
                        position: 'top-right',
                        className: 'bg-emerald-600 text-white border-none',
                    },
                );
                const dernierRecuId = page?.props?.flash?.dernier_recu_id;
                if (dernierRecuId) {
                    window.open(
                        buildReceiptPrintUrl(dernierRecuId, receiptFormat),
                        '_blank',
                    );
                }
                reset();
                onOpenChange(false);
            },
            onError: (err) => {
                toast.error(
                    err.error ||
                        'Erreur lors de l’enregistrement du versement.',
                    {
                        position: 'top-right',
                    },
                );
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-800 sm:text-xl">
                        <DollarSign className="h-6 w-6 shrink-0 text-emerald-600" />
                        Guichet Caisse : Enregistrer un Versement
                    </DialogTitle>
                    <DialogDescription>
                        Émettez un reçu officiel infalsifiable avec QR Code et
                        ventilation par rubrique.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
                    {/* Sélection de l'élève avec zone de recherche intégrée */}
                    <div className="min-w-0 space-y-1.5">
                        <Label htmlFor="compte_select">
                            Élève bénéficiaire{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <SearchableSelect
                            id="compte_select"
                            options={compteOptions}
                            value={selectedCompteId}
                            onValueChange={(val) => {
                                setSelectedCompteId(val);
                                setData('compte_financier_id', val);
                            }}
                            placeholder="Rechercher par nom ou matricule..."
                            searchPlaceholder="Tapez un nom, matricule ou une classe..."
                            emptyMessage="Aucun élève trouvé pour"
                        />
                        {errors.compte_financier_id && (
                            <p className="text-xs text-red-500">
                                {errors.compte_financier_id}
                            </p>
                        )}
                    </div>

                    {/* Aperçu du compte élève sélectionné : 1 colonne sur mobile, 3 colonnes dès sm */}
                    {activeCompte && (
                        <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-3">
                            <div className="flex items-center justify-between sm:block">
                                <span className="block text-slate-500">
                                    Total Exigible
                                </span>
                                <span className="font-semibold text-slate-800 tabular-nums">
                                    {Number(
                                        activeCompte.montant_net_exigible,
                                    ).toLocaleString('fr-FR')}{' '}
                                    FCFA
                                </span>
                            </div>
                            <div className="flex items-center justify-between sm:block">
                                <span className="block text-slate-500">
                                    Déjà Payé
                                </span>
                                <span className="font-semibold text-emerald-600 tabular-nums">
                                    {Number(
                                        activeCompte.total_paye,
                                    ).toLocaleString('fr-FR')}{' '}
                                    FCFA
                                </span>
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 sm:block sm:border-t-0 sm:pt-0">
                                <span className="block text-slate-500">
                                    Solde Restant Dû
                                </span>
                                <span className="text-sm font-bold text-red-600 tabular-nums">
                                    {Number(
                                        activeCompte.solde_restant,
                                    ).toLocaleString('fr-FR')}{' '}
                                    FCFA
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Lignes de ventilation adaptées aux petits écrans */}
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Label className="text-sm font-semibold">
                                Ventilation des frais à encaisser
                            </Label>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addVentilation}
                                className="flex h-7 items-center gap-1 text-xs"
                            >
                                <Plus className="h-3.5 w-3.5 shrink-0" />{' '}
                                Ajouter une rubrique
                            </Button>
                        </div>

                        <div className="space-y-2">
                            {ventilations.map((vent, idx) => (
                                <div
                                    key={idx}
                                    className="flex flex-col gap-2 rounded-md border border-slate-200 p-2 sm:flex-row sm:items-center sm:border-0 sm:p-0"
                                >
                                    <Input
                                        placeholder="Rubrique (ex: Scolarité Tranche 1)"
                                        value={vent.libelle}
                                        onChange={(e) =>
                                            updateVentilation(
                                                idx,
                                                'libelle',
                                                e.target.value,
                                            )
                                        }
                                        className="min-w-0 flex-1"
                                        required
                                    />
                                    <div className="flex items-center gap-2">
                                        <Input
                                            type="number"
                                            placeholder="Montant FCFA"
                                            value={vent.montant || ''}
                                            onChange={(e) =>
                                                updateVentilation(
                                                    idx,
                                                    'montant',
                                                    e.target.value,
                                                )
                                            }
                                            className="flex-1 text-right font-medium tabular-nums sm:w-36 sm:flex-none"
                                            required
                                            min={1}
                                        />
                                        {ventilations.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() =>
                                                    removeVentilation(idx)
                                                }
                                                className="h-9 w-9 shrink-0 text-red-500 hover:text-red-700"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                            <span className="text-xs font-semibold text-slate-500 uppercase">
                                Montant Total Encaissé :
                            </span>
                            <span
                                className={`text-base font-bold tabular-nums ${
                                    depasseSoldeRestant
                                        ? 'text-red-600'
                                        : 'text-emerald-600'
                                }`}
                            >
                                {Number(data.montant_total || 0).toLocaleString(
                                    'fr-FR',
                                )}{' '}
                                FCFA
                            </span>
                        </div>
                        {depasseSoldeRestant && (
                            <p className="text-right text-xs font-semibold text-red-600">
                                Le montant saisi dépasse le reste à payer (
                                {soldeRestantCompte.toLocaleString('fr-FR')}{' '}
                                FCFA).
                            </p>
                        )}
                    </div>

                    {/* Date, mode de règlement et référence */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="min-w-0 space-y-1">
                            <Label htmlFor="date_versement">
                                Date du versement{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="date_versement"
                                type="date"
                                min="2020-01-01"
                                max={aujourdhuiIso}
                                value={formatDateForInput(data.date_versement)}
                                onChange={(e) =>
                                    setData('date_versement', e.target.value)
                                }
                                required
                            />
                            {errors.date_versement && (
                                <p className="text-xs text-red-500">
                                    {errors.date_versement}
                                </p>
                            )}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <Label htmlFor="mode_paiement">
                                Mode de Paiement{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={data.mode_paiement}
                                onValueChange={(val: ModePaiement) =>
                                    setData('mode_paiement', val)
                                }
                            >
                                <SelectTrigger id="mode_paiement">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="especes">
                                        Espèces (Guichet)
                                    </SelectItem>
                                    <SelectItem value="mobile_money_manuel">
                                        Mobile Money (Manuel / TxID)
                                    </SelectItem>
                                    <SelectItem value="virement">
                                        Virement Bancaire
                                    </SelectItem>
                                    <SelectItem value="cheque">
                                        Chèque Bancaire
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="min-w-0 space-y-1">
                            <Label htmlFor="reference_paiement">
                                Réf. Transaction / N° Chèque
                            </Label>
                            <Input
                                id="reference_paiement"
                                placeholder="TxID MoMo, N° bordereau..."
                                value={data.reference_paiement}
                                onChange={(e) =>
                                    setData(
                                        'reference_paiement',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                    </div>

                    {/* Informations du payeur */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="min-w-0 space-y-1">
                            <Label htmlFor="payeur_nom">
                                Nom du Payeur / Parent
                            </Label>
                            <Input
                                id="payeur_nom"
                                placeholder="Nom et prénom..."
                                value={data.payeur_nom}
                                onChange={(e) =>
                                    setData('payeur_nom', e.target.value)
                                }
                            />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <Label htmlFor="payeur_telephone">
                                Téléphone du Payeur
                            </Label>
                            <Input
                                id="payeur_telephone"
                                placeholder="+237 6..."
                                value={data.payeur_telephone}
                                onChange={(e) =>
                                    setData('payeur_telephone', e.target.value)
                                }
                            />
                        </div>
                    </div>

                    {/* Remarques */}
                    <div className="space-y-1">
                        <Label htmlFor="observations">
                            Observations / Remarques
                        </Label>
                        <Textarea
                            id="observations"
                            rows={2}
                            placeholder="Observations comptables..."
                            value={data.observations}
                            onChange={(e) =>
                                setData('observations', e.target.value)
                            }
                        />
                    </div>

                    <DialogFooter className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        {/* Choix mémorisé du format de sortie caisse : Reçu A4 (2 exemplaires/page) vs Ticket thermique 80mm */}
                        <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
                            <button
                                type="button"
                                onClick={() => {
                                    setReceiptFormat('a4');
                                    setPreferredReceiptFormat('a4');
                                }}
                                className={`cursor-pointer rounded-sm px-2.5 py-1 font-semibold transition-colors ${
                                    receiptFormat === 'a4'
                                        ? 'bg-emerald-600 text-white'
                                        : 'text-slate-600 hover:bg-slate-200/70'
                                }`}
                            >
                                Reçu A4
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setReceiptFormat('ticket');
                                    setPreferredReceiptFormat('ticket');
                                }}
                                className={`cursor-pointer rounded-sm px-2.5 py-1 font-semibold transition-colors ${
                                    receiptFormat === 'ticket'
                                        ? 'bg-emerald-600 text-white'
                                        : 'text-slate-600 hover:bg-slate-200/70'
                                }`}
                            >
                                Ticket 80mm
                            </button>
                        </div>

                        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full sm:w-auto"
                                onClick={() => onOpenChange(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    processing ||
                                    !selectedCompteId ||
                                    Number(data.montant_total) <= 0 ||
                                    soldeRestantCompte <= 0 ||
                                    depasseSoldeRestant
                                }
                                className="flex w-full items-center justify-center gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
                            >
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                {processing
                                    ? 'Encaissement en cours...'
                                    : receiptFormat === 'ticket'
                                      ? 'Valider & Ticket 80mm'
                                      : 'Valider & Émettre le Reçu'}
                            </Button>
                        </div>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
