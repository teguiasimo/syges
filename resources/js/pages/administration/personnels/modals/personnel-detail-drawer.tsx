import {
    Building2,
    CheckCircle2,
    GraduationCap,
    KeyRound,
    Phone,
    UserX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, getAvatarStyle } from '@/lib/utils';
import type { Personnel } from '@/types/personnel';

/**
 * Propriétés attendues par la vue détaillée d'un membre du personnel.
 */
interface PersonnelDetailDrawerProps {
    /** Fiche du personnel à afficher */
    personnel: Personnel | null;
    /** Indique si le dialogue est ouvert */
    isOpen: boolean;
    /** Callback de fermeture */
    onClose: () => void;
    /** Callback optionnel pour déclencher la modification */
    onEdit?: (personnel: Personnel) => void;
}

/**
 * Composant d'affichage détaillé de la fiche 360° d'un membre du personnel.
 */
export function PersonnelDetailDrawer({
    personnel,
    isOpen,
    onClose,
    onEdit,
}: PersonnelDetailDrawerProps) {
    if (!personnel) return null;

    // Détermination de la couleur du badge de statut
    const getStatusVariant = (statut: string) => {
        switch (statut) {
            case 'Actif':
                return 'bg-emerald-50 text-emerald-700 border-emerald-200';
            case 'En congé':
                return 'bg-blue-50 text-blue-700 border-blue-200';
            case 'Suspendu':
                return 'bg-amber-50 text-amber-700 border-amber-200';
            default:
                return 'bg-zinc-100 text-zinc-700 border-zinc-200';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto p-4 sm:max-w-3xl sm:p-6">
                <DialogHeader className="border-b pb-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                            <div
                                className={`flex size-12 shrink-0 items-center justify-center rounded-xl border text-lg font-bold ${getAvatarStyle(personnel.nom + ' ' + (personnel.prenom || ''))}`}
                            >
                                {personnel.nom.slice(0, 1)}
                                {personnel.prenom
                                    ? personnel.prenom.slice(0, 1)
                                    : ''}
                            </div>
                            <div>
                                <DialogTitle className="text-foreground text-xl font-bold">
                                    {personnel.nom} {personnel.prenom}
                                </DialogTitle>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                    <span className="bg-muted text-muted-foreground rounded border px-2 py-0.5 font-mono text-xs font-semibold">
                                        {personnel.matricule}
                                    </span>
                                    <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getStatusVariant(personnel.statut)}`}
                                    >
                                        {personnel.statut}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {personnel.user && (
                            <div className="flex items-center gap-2 self-start rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-700 sm:self-auto">
                                <KeyRound className="size-4 text-teal-600" />
                                <span>
                                    Compte SYGES lié ({personnel.user.login})
                                </span>
                            </div>
                        )}
                    </div>
                </DialogHeader>

                <div className="space-y-6 pt-2">
                    {/* CARTE 1 : AFFECTATION & CONTRAT */}
                    <div className="bg-card space-y-3 rounded-xl border p-4 shadow-xs">
                        <div className="text-foreground flex items-center gap-2 border-b pb-2 text-sm font-semibold">
                            <Building2 className="size-4 text-blue-600" />
                            <span>Affectation Administrative & Contrat</span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 text-xs min-[420px]:grid-cols-2 sm:grid-cols-3">
                            <div>
                                <span className="text-muted-foreground block">
                                    Établissement
                                </span>
                                <strong className="text-foreground text-sm font-medium">
                                    {personnel.etablissement
                                        ? `${personnel.etablissement.nom} (${personnel.etablissement.code})`
                                        : 'Non renseigné'}
                                </strong>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Fonction Principale
                                </span>
                                <strong className="text-foreground text-sm font-medium">
                                    {personnel.fonction_principale}
                                </strong>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Type de Contrat
                                </span>
                                <strong className="text-foreground text-sm font-medium">
                                    {personnel.type_contrat}
                                </strong>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Date d'Embauche
                                </span>
                                <strong className="text-foreground font-medium">
                                    {personnel.date_embauche
                                        ? formatDate(personnel.date_embauche)
                                        : '-'}
                                </strong>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Numéro CNPS
                                </span>
                                <strong className="text-foreground font-medium">
                                    {personnel.numero_cnps || 'Non renseigné'}
                                </strong>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Diplôme le plus élevé
                                </span>
                                <strong className="text-foreground font-medium">
                                    {personnel.diplome_plus_eleve ||
                                        'Non renseigné'}
                                </strong>
                            </div>
                        </div>
                    </div>

                    {/* CARTE 2 : VOLET PÉDAGOGIQUE (ENSEIGNANT) */}
                    {personnel.is_enseignant && (
                        <div className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-4">
                            <div className="text-foreground flex items-center gap-2 border-b pb-2 text-sm font-semibold">
                                <GraduationCap className="size-4 text-teal-600" />
                                <span>
                                    Profil Pédagogique & Charge d'Enseignement
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-3 text-xs min-[420px]:grid-cols-2 sm:grid-cols-4">
                                <div>
                                    <span className="text-muted-foreground block">
                                        Département
                                    </span>
                                    <strong className="text-foreground text-sm font-medium">
                                        {personnel.departement
                                            ? personnel.departement.nom
                                            : 'Aucun'}
                                    </strong>
                                </div>

                                <div>
                                    <span className="text-muted-foreground block">
                                        Discipline / Spécialité
                                    </span>
                                    <strong className="text-foreground text-sm font-medium">
                                        {personnel.specialite || 'Généraliste'}
                                    </strong>
                                </div>

                                <div>
                                    <span className="text-muted-foreground block">
                                        Quota Hebdomadaire
                                    </span>
                                    <strong className="text-sm font-semibold text-teal-700">
                                        {personnel.volume_horaire_hebdo} heures
                                        / sem.
                                    </strong>
                                </div>

                                <div>
                                    <span className="text-muted-foreground block">
                                        Taux Vacation
                                    </span>
                                    <strong className="text-foreground text-sm font-medium">
                                        {personnel.taux_horaire_vacation
                                            ? `${Number(personnel.taux_horaire_vacation).toLocaleString()} FCFA/h`
                                            : 'Non applicable'}
                                    </strong>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CARTE 3 : COORDONNÉES ET CONTACTS */}
                    <div className="bg-card space-y-3 rounded-xl border p-4 shadow-xs">
                        <div className="text-foreground flex items-center gap-2 border-b pb-2 text-sm font-semibold">
                            <Phone className="size-4 text-amber-600" />
                            <span>Coordonnées & Informations Personnelles</span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 text-xs min-[420px]:grid-cols-2 sm:grid-cols-3">
                            <div>
                                <span className="text-muted-foreground block">
                                    Téléphone Principal
                                </span>
                                <a
                                    href={`tel:${personnel.telephone}`}
                                    className="text-sm font-medium text-teal-600 hover:underline"
                                >
                                    {personnel.telephone}
                                </a>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Téléphone Secondaire
                                </span>
                                <span className="text-foreground font-medium">
                                    {personnel.telephone_secondaire || '-'}
                                </span>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Email
                                </span>
                                {personnel.email ? (
                                    <a
                                        href={`mailto:${personnel.email}`}
                                        className="font-medium text-teal-600 hover:underline"
                                    >
                                        {personnel.email}
                                    </a>
                                ) : (
                                    <span className="text-muted-foreground">
                                        -
                                    </span>
                                )}
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Genre
                                </span>
                                <span className="text-foreground font-medium">
                                    {personnel.sexe === 'M'
                                        ? 'Masculin'
                                        : 'Féminin'}
                                </span>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Date & Lieu de Naissance
                                </span>
                                <span className="text-foreground font-medium">
                                    {personnel.date_naissance
                                        ? formatDate(personnel.date_naissance)
                                        : '-'}
                                    {personnel.lieu_naissance
                                        ? ` à ${personnel.lieu_naissance}`
                                        : ''}
                                </span>
                            </div>

                            <div>
                                <span className="text-muted-foreground block">
                                    Adresse Géographique
                                </span>
                                <span className="text-foreground font-medium">
                                    {personnel.adresse || '-'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* CARTE 4 : COMPTE UTILISATEUR APPLICATIF */}
                    <div className="bg-card space-y-3 rounded-xl border p-4 shadow-xs">
                        <div className="text-foreground flex items-center gap-2 border-b pb-2 text-sm font-semibold">
                            <KeyRound className="size-4 text-teal-600" />
                            <span>Accès Applicatif SYGES</span>
                        </div>

                        {personnel.user ? (
                            <div className="grid grid-cols-1 gap-3 text-xs min-[420px]:grid-cols-2 sm:grid-cols-3">
                                <div>
                                    <span className="text-muted-foreground block">
                                        Identifiant (Login)
                                    </span>
                                    <strong className="text-foreground font-mono text-sm">
                                        {personnel.user.login}
                                    </strong>
                                </div>

                                <div>
                                    <span className="text-muted-foreground block">
                                        Email Système
                                    </span>
                                    <span className="text-foreground font-medium">
                                        {personnel.user.email}
                                    </span>
                                </div>

                                <div>
                                    <span className="text-muted-foreground block">
                                        Statut du Compte
                                    </span>
                                    <span
                                        className={`inline-flex items-center gap-1 font-semibold ${personnel.user.is_active ? 'text-emerald-600' : 'text-rose-600'}`}
                                    >
                                        {personnel.user.is_active ? (
                                            <>
                                                <CheckCircle2 className="size-3.5" />{' '}
                                                Actif
                                            </>
                                        ) : (
                                            <>
                                                <UserX className="size-3.5" />{' '}
                                                Suspendu
                                            </>
                                        )}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className="text-muted-foreground flex items-center gap-2 py-2 text-xs">
                                <UserX className="size-4" />
                                <span>
                                    Aucun compte utilisateur SYGES n'est
                                    actuellement rattaché à ce personnel. Vous
                                    pouvez en associer un en modifiant sa fiche.
                                </span>
                            </div>
                        )}
                    </div>

                    {/* OBSERVATIONS ÉVENTUELLES */}
                    {personnel.observations && (
                        <div className="bg-muted/40 space-y-1 rounded-lg border p-3 text-xs">
                            <span className="text-foreground block font-semibold">
                                Observations & Notes RH :
                            </span>
                            <p className="text-muted-foreground whitespace-pre-line">
                                {personnel.observations}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer responsive */}
                <DialogFooter className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        className="w-full cursor-pointer sm:w-auto"
                    >
                        Fermer
                    </Button>
                    {onEdit && (
                        <Button
                            type="button"
                            onClick={() => {
                                onClose();
                                onEdit(personnel);
                            }}
                            className="w-full cursor-pointer bg-teal-600 font-semibold text-white hover:bg-teal-700 sm:w-auto"
                        >
                            Modifier la fiche
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
