import { useForm } from '@inertiajs/react';
import {
    Briefcase,
    Building2,
    Check,
    GraduationCap,
    KeyRound,
    Mail,
    Phone,
    User,
} from 'lucide-react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type {
    AvailableUserOption,
    Departement,
    EtablissementOption,
    Personnel,
} from '@/types/personnel';

/**
 * Propriétés attendues par la modale de modification d'une fiche personnel.
 */
interface EditPersonnelModalProps {
    /** Membre du personnel sélectionné pour modification */
    personnel: Personnel | null;
    /** Indique si la modale est ouverte */
    isOpen: boolean;
    /** Callback de fermeture */
    onClose: () => void;
    /** Liste des établissements scolaires */
    etablissements: EtablissementOption[];
    /** Liste des départements pédagogiques */
    departements: Departement[];
    /** Comptes utilisateurs disponibles pour liaison */
    availableUsers: AvailableUserOption[];
}

/**
 * Fonctions types prédéfinies pour le personnel scolaire.
 */
const FONCTIONS_PREDEFINIES = [
    'Directeur',
    'Directrice',
    'Proviseur',
    'Principal',
    "Chef d'établissement",
    'Directeur des Études',
    'Censeur',
    'Surveillant Général',
    'Économe / Comptable',
    'Secrétaire',
    'Enseignant',
    'Maître',
    'Maîtresse',
    'Documentaliste / Bibliothécaire',
    'Infirmier(ère)',
    'Psychologue scolaire',
    "Agent d'entretien",
    'Gardien / Sécurité',
    'Chauffeur',
    'Autre',
];

/**
 * Types de contrats de travail usuels.
 */
const TYPES_CONTRAT = [
    'Permanent',
    'CDI (Contrat à Durée Indéterminée)',
    'CDD (Contrat à Durée Déterminée)',
    'Vacataire / Horaire',
    'Fonctionnaire',
    'Stagiaire',
    'Prestataire externe',
];

/**
 * Statuts administratifs possibles.
 */
const STATUTS_ADMIN = [
    'Actif',
    'En congé',
    'Suspendu',
    'Démissionnaire',
    'Retraité',
    'Licencié',
];

/**
 * Modale de modification de la fiche administrative, contractuelle et pédagogique d'un employé.
 */
export function EditPersonnelModal({
    personnel,
    isOpen,
    onClose,
    etablissements,
    departements,
    availableUsers,
}: EditPersonnelModalProps) {
    const {
        data,
        setData,
        put,
        processing,
        errors,
        reset: _reset,
        clearErrors,
    } = useForm({
        nom: '',
        prenom: '',
        sexe: 'M' as 'M' | 'F',
        date_naissance: '',
        lieu_naissance: '',
        telephone: '',
        telephone_secondaire: '',
        email: '',
        adresse: '',
        etablissement_id: 1,
        departement_id: '' as string | number,
        fonction_principale: 'Enseignant',
        type_contrat: 'CDI (Contrat à Durée Indéterminée)',
        date_embauche: '',
        statut: 'Actif',
        numero_cnps: '',
        diplome_plus_eleve: '',
        observations: '',
        is_enseignant: true,
        specialite: '',
        volume_horaire_hebdo: 18,
        taux_horaire_vacation: '' as string | number,
        user_id: '' as string | number,
    });

    // Synchronisation des valeurs du formulaire lorsque le personnel sélectionné change
    useEffect(() => {
        if (personnel) {
            setData({
                nom: personnel.nom,
                prenom: personnel.prenom || '',
                sexe: personnel.sexe,
                date_naissance: personnel.date_naissance
                    ? personnel.date_naissance.split('T')[0]
                    : '',
                lieu_naissance: personnel.lieu_naissance || '',
                telephone: personnel.telephone,
                telephone_secondaire: personnel.telephone_secondaire || '',
                email: personnel.email || '',
                adresse: personnel.adresse || '',
                etablissement_id: personnel.etablissement_id,
                departement_id: personnel.departement_id || '',
                fonction_principale: personnel.fonction_principale,
                type_contrat: personnel.type_contrat,
                date_embauche: personnel.date_embauche
                    ? personnel.date_embauche.split('T')[0]
                    : '',
                statut: personnel.statut,
                numero_cnps: personnel.numero_cnps || '',
                diplome_plus_eleve: personnel.diplome_plus_eleve || '',
                observations: personnel.observations || '',
                is_enseignant: personnel.is_enseignant,
                specialite: personnel.specialite || '',
                volume_horaire_hebdo: personnel.volume_horaire_hebdo,
                taux_horaire_vacation: personnel.taux_horaire_vacation || '',
                user_id: personnel.user_id || '',
            });
            clearErrors();
        }
    }, [personnel]);

    /**
     * Traitement de la soumission de la mise à jour.
     */
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!personnel) return;

        put(`/administration/personnels/${personnel.id}`, {
            onSuccess: () => {
                toast.success('Fiche personnel mise à jour !', {
                    description: `Les modifications de ${data.nom} ont été enregistrées avec succès.`,
                    position: 'top-right',
                    className: 'bg-emerald-600 text-white border-emerald-700',
                });
                onClose();
            },
            onError: () => {
                toast.error('Erreur lors de la modification', {
                    description:
                        'Veuillez vérifier les informations renseignées.',
                    position: 'top-right',
                });
            },
        });
    };

    if (!personnel) return null;

    // Utilisateurs disponibles comprenant l'utilisateur déjà rattaché
    const userOptions = [...availableUsers];
    if (
        personnel.user &&
        !userOptions.find((u) => u.id === personnel.user?.id)
    ) {
        userOptions.unshift({
            id: personnel.user.id,
            name: personnel.user.name,
            email: personnel.user.email,
            login: personnel.user.login,
        });
    }

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] w-[95vw] overflow-y-auto p-4 sm:max-w-4xl sm:p-6">
                <DialogHeader className="border-b pb-4">
                    <DialogTitle className="text-foreground flex items-center gap-2 text-xl font-bold">
                        <div className="shrink-0 rounded-lg border border-teal-200 bg-teal-50 p-2 text-teal-600">
                            <Briefcase className="size-5" />
                        </div>
                        <span>
                            Modifier la fiche : {personnel.nom}{' '}
                            {personnel.prenom}
                        </span>
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground mt-1 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                        <span>
                            Matricule officiel :{' '}
                            <strong className="text-foreground font-mono">
                                {personnel.matricule}
                            </strong>
                        </span>
                        {personnel.user && (
                            <span className="inline-flex items-center gap-1 font-medium text-teal-600">
                                <KeyRound className="size-3.5" /> Compte
                                utilisateur SYGES actif
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6 pt-2">
                    {/* SECTION 1 : ÉTAT CIVIL */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 border-b pb-2">
                            <User className="size-4 text-blue-600" />
                            <h3 className="text-foreground text-sm font-semibold tracking-wide uppercase">
                                1. État Civil & Coordonnées
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                                <Label
                                    htmlFor="edit_nom"
                                    className="text-xs font-semibold"
                                >
                                    Nom de famille{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="edit_nom"
                                    required
                                    value={data.nom}
                                    onChange={(e) =>
                                        setData('nom', e.target.value)
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                                {errors.nom && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.nom}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_prenom"
                                    className="text-xs font-semibold"
                                >
                                    Prénom(s)
                                </Label>
                                <Input
                                    id="edit_prenom"
                                    value={data.prenom}
                                    onChange={(e) =>
                                        setData('prenom', e.target.value)
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                                {errors.prenom && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.prenom}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_sexe"
                                    className="text-xs font-semibold"
                                >
                                    Genre{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <Select
                                    value={data.sexe}
                                    onValueChange={(val: 'M' | 'F') =>
                                        setData('sexe', val)
                                    }
                                >
                                    <SelectTrigger
                                        id="edit_sexe"
                                        className="mt-1 h-9 text-sm"
                                    >
                                        <SelectValue placeholder="Sélectionner" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="M">
                                            Masculin (M)
                                        </SelectItem>
                                        <SelectItem value="F">
                                            Féminin (F)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                            <div>
                                <Label
                                    htmlFor="edit_telephone"
                                    className="text-xs font-semibold"
                                >
                                    Téléphone principal{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <div className="relative mt-1">
                                    <Phone className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
                                    <Input
                                        id="edit_telephone"
                                        required
                                        value={data.telephone}
                                        onChange={(e) =>
                                            setData('telephone', e.target.value)
                                        }
                                        className="h-9 pl-8 text-sm"
                                    />
                                </div>
                                {errors.telephone && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.telephone}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_telephone_secondaire"
                                    className="text-xs font-semibold"
                                >
                                    Téléphone secondaire
                                </Label>
                                <Input
                                    id="edit_telephone_secondaire"
                                    value={data.telephone_secondaire}
                                    onChange={(e) =>
                                        setData(
                                            'telephone_secondaire',
                                            e.target.value,
                                        )
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <Label
                                    htmlFor="edit_email"
                                    className="text-xs font-semibold"
                                >
                                    Email de contact
                                </Label>
                                <div className="relative mt-1">
                                    <Mail className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
                                    <Input
                                        id="edit_email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setData('email', e.target.value)
                                        }
                                        className="h-9 pl-8 text-sm"
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.email}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                                <Label
                                    htmlFor="edit_date_naissance"
                                    className="text-xs font-semibold"
                                >
                                    Date de naissance
                                </Label>
                                <Input
                                    id="edit_date_naissance"
                                    type="date"
                                    value={data.date_naissance}
                                    onChange={(e) =>
                                        setData(
                                            'date_naissance',
                                            e.target.value,
                                        )
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_lieu_naissance"
                                    className="text-xs font-semibold"
                                >
                                    Lieu de naissance
                                </Label>
                                <Input
                                    id="edit_lieu_naissance"
                                    value={data.lieu_naissance}
                                    onChange={(e) =>
                                        setData(
                                            'lieu_naissance',
                                            e.target.value,
                                        )
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_adresse"
                                    className="text-xs font-semibold"
                                >
                                    Adresse / Quartier
                                </Label>
                                <Input
                                    id="edit_adresse"
                                    value={data.adresse}
                                    onChange={(e) =>
                                        setData('adresse', e.target.value)
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SECTION 2 : AFFECTATION & DONNÉES RH */}
                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-2 border-b pb-2">
                            <Building2 className="size-4 text-blue-600" />
                            <h3 className="text-foreground text-sm font-semibold tracking-wide uppercase">
                                2. Affectation & Contrat
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="min-w-0">
                                <Label
                                    htmlFor="edit_etablissement_id"
                                    className="text-xs font-semibold"
                                >
                                    Établissement{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <div className="mt-1">
                                    <SearchableSelect
                                        id="edit_etablissement_id"
                                        options={etablissements.map((etab) => ({
                                            value: String(etab.id),
                                            label: etab.nom,
                                            description: etab.code
                                                ? `Code : ${etab.code}`
                                                : undefined,
                                        }))}
                                        value={String(data.etablissement_id)}
                                        onValueChange={(val) => {
                                            if (val)
                                                setData(
                                                    'etablissement_id',
                                                    Number(val),
                                                );
                                        }}
                                        placeholder="Choisir un établissement"
                                        searchPlaceholder="Rechercher un établissement..."
                                        emptyMessage="Aucun établissement trouvé."
                                        className="h-9 text-sm font-normal"
                                    />
                                </div>
                            </div>

                            <div className="min-w-0">
                                <Label
                                    htmlFor="edit_fonction"
                                    className="text-xs font-semibold"
                                >
                                    Fonction principale{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <Select
                                    value={data.fonction_principale}
                                    onValueChange={(val) => {
                                        const isTeacherFunction = [
                                            'Enseignant',
                                            'Maître',
                                            'Maîtresse',
                                            'Maitre',
                                            'Maitresse',
                                        ].includes(val);
                                        setData((prev) => ({
                                            ...prev,
                                            fonction_principale: val,
                                            is_enseignant: isTeacherFunction
                                                ? true
                                                : prev.is_enseignant,
                                        }));
                                    }}
                                >
                                    <SelectTrigger
                                        id="edit_fonction"
                                        className="mt-1 h-9 text-sm"
                                    >
                                        <SelectValue placeholder="Choisir une fonction" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {FONCTIONS_PREDEFINIES.map((fn) => (
                                            <SelectItem key={fn} value={fn}>
                                                {fn}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_type_contrat"
                                    className="text-xs font-semibold"
                                >
                                    Type de contrat{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <Select
                                    value={data.type_contrat}
                                    onValueChange={(val) =>
                                        setData('type_contrat', val)
                                    }
                                >
                                    <SelectTrigger
                                        id="edit_type_contrat"
                                        className="mt-1 h-9 text-sm"
                                    >
                                        <SelectValue placeholder="Choisir un contrat" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {TYPES_CONTRAT.map((ct) => (
                                            <SelectItem key={ct} value={ct}>
                                                {ct}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                            <div>
                                <Label
                                    htmlFor="edit_date_embauche"
                                    className="text-xs font-semibold"
                                >
                                    Date d'embauche{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="edit_date_embauche"
                                    type="date"
                                    required
                                    value={data.date_embauche}
                                    onChange={(e) =>
                                        setData('date_embauche', e.target.value)
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_statut"
                                    className="text-xs font-semibold"
                                >
                                    Statut administratif{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <Select
                                    value={data.statut}
                                    onValueChange={(val) =>
                                        setData('statut', val)
                                    }
                                >
                                    <SelectTrigger
                                        id="edit_statut"
                                        className="mt-1 h-9 text-sm"
                                    >
                                        <SelectValue placeholder="Choisir un statut" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {STATUTS_ADMIN.map((st) => (
                                            <SelectItem key={st} value={st}>
                                                {st}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_numero_cnps"
                                    className="text-xs font-semibold"
                                >
                                    Numéro CNPS
                                </Label>
                                <Input
                                    id="edit_numero_cnps"
                                    value={data.numero_cnps}
                                    onChange={(e) =>
                                        setData('numero_cnps', e.target.value)
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>

                            <div>
                                <Label
                                    htmlFor="edit_diplome"
                                    className="text-xs font-semibold"
                                >
                                    Diplôme le plus élevé
                                </Label>
                                <Input
                                    id="edit_diplome"
                                    value={data.diplome_plus_eleve}
                                    onChange={(e) =>
                                        setData(
                                            'diplome_plus_eleve',
                                            e.target.value,
                                        )
                                    }
                                    className="mt-1 h-9 text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SECTION 3 : QUALIFICATION PÉDAGOGIQUE */}
                    <div className="space-y-4 border-t pt-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <GraduationCap className="size-4 text-blue-600" />
                                <h3 className="text-foreground text-sm font-semibold tracking-wide uppercase">
                                    3. Profil Pédagogique (Enseignant)
                                </h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="edit_is_enseignant"
                                    checked={data.is_enseignant}
                                    onCheckedChange={(checked) =>
                                        setData('is_enseignant', !!checked)
                                    }
                                />
                                <Label
                                    htmlFor="edit_is_enseignant"
                                    className="cursor-pointer text-xs font-medium"
                                >
                                    Activer les paramètres enseignants
                                </Label>
                            </div>
                        </div>

                        {data.is_enseignant && (
                            <div className="animate-in fade-in-50 grid grid-cols-1 gap-4 rounded-xl border border-blue-100 bg-blue-50/40 p-4 sm:grid-cols-4">
                                <div className="min-w-0">
                                    <Label
                                        htmlFor="edit_departement_id"
                                        className="text-xs font-semibold"
                                    >
                                        Département pédagogique
                                    </Label>
                                    <div className="mt-1">
                                        <SearchableSelect
                                            id="edit_departement_id"
                                            options={[
                                                {
                                                    value: 'none',
                                                    label: 'Aucun département',
                                                },
                                                ...departements.map((dep) => ({
                                                    value: String(dep.id),
                                                    label: dep.nom,
                                                    description: dep.code
                                                        ? `Code : ${dep.code}`
                                                        : undefined,
                                                })),
                                            ]}
                                            value={
                                                data.departement_id
                                                    ? String(
                                                          data.departement_id,
                                                      )
                                                    : 'none'
                                            }
                                            onValueChange={(val) =>
                                                setData(
                                                    'departement_id',
                                                    !val || val === 'none'
                                                        ? ''
                                                        : Number(val),
                                                )
                                            }
                                            placeholder="Aucun département"
                                            searchPlaceholder="Rechercher un département..."
                                            emptyMessage="Aucun département trouvé."
                                            className="bg-background h-9 text-sm font-normal"
                                        />
                                    </div>
                                </div>

                                <div className="min-w-0">
                                    <Label
                                        htmlFor="edit_specialite"
                                        className="text-xs font-semibold"
                                    >
                                        Spécialité / Discipline
                                    </Label>
                                    <Input
                                        id="edit_specialite"
                                        value={data.specialite}
                                        onChange={(e) =>
                                            setData(
                                                'specialite',
                                                e.target.value,
                                            )
                                        }
                                        className="bg-background mt-1 h-9 text-sm"
                                    />
                                </div>

                                <div>
                                    <Label
                                        htmlFor="edit_volume_horaire"
                                        className="text-xs font-semibold"
                                    >
                                        Quota légal hebdo (heures)
                                    </Label>
                                    <Input
                                        id="edit_volume_horaire"
                                        type="number"
                                        step="0.5"
                                        value={data.volume_horaire_hebdo}
                                        onChange={(e) =>
                                            setData(
                                                'volume_horaire_hebdo',
                                                parseFloat(e.target.value) || 0,
                                            )
                                        }
                                        className="bg-background mt-1 h-9 text-sm"
                                    />
                                </div>

                                <div>
                                    <Label
                                        htmlFor="edit_taux_vacation"
                                        className="text-xs font-semibold"
                                    >
                                        Taux vacation (FCFA / heure)
                                    </Label>
                                    <Input
                                        id="edit_taux_vacation"
                                        type="number"
                                        step="500"
                                        value={data.taux_horaire_vacation}
                                        onChange={(e) =>
                                            setData(
                                                'taux_horaire_vacation',
                                                e.target.value,
                                            )
                                        }
                                        className="bg-background mt-1 h-9 text-sm"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* SECTION 4 : COMPTE UTILISATEUR RATTACHÉ */}
                    <div className="space-y-4 border-t pt-2">
                        <div className="flex items-center gap-2">
                            <KeyRound className="size-4 text-teal-600" />
                            <h3 className="text-foreground text-sm font-semibold tracking-wide uppercase">
                                4. Liaison Compte Utilisateur SYGES
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="min-w-0">
                                <Label
                                    htmlFor="edit_user_id"
                                    className="text-xs font-semibold"
                                >
                                    Compte utilisateur rattaché
                                </Label>
                                <div className="mt-1">
                                    <SearchableSelect
                                        id="edit_user_id"
                                        options={[
                                            {
                                                value: 'none',
                                                label: 'Aucun compte utilisateur (dissocier)',
                                            },
                                            ...userOptions.map((u) => ({
                                                value: String(u.id),
                                                label: u.name,
                                                description: `login : ${u.login}`,
                                            })),
                                        ]}
                                        value={
                                            data.user_id
                                                ? String(data.user_id)
                                                : 'none'
                                        }
                                        onValueChange={(val) =>
                                            setData(
                                                'user_id',
                                                !val || val === 'none'
                                                    ? ''
                                                    : Number(val),
                                            )
                                        }
                                        placeholder="Aucun compte rattaché"
                                        searchPlaceholder="Rechercher par nom ou login..."
                                        emptyMessage="Aucun compte utilisateur trouvé."
                                        className="h-9 text-sm font-normal"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Pied de dialogue responsive */}
                    <DialogFooter className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="w-full cursor-pointer sm:w-auto"
                        >
                            Annuler
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full cursor-pointer bg-teal-600 font-semibold text-white hover:bg-teal-700 sm:w-auto"
                        >
                            <Check className="mr-1.5 size-4" />
                            {processing
                                ? 'Enregistrement...'
                                : 'Mettre à jour la fiche'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
