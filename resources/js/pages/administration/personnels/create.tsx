import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Briefcase,
    Building2,
    Check,
    GraduationCap,
    KeyRound,
    PlusCircle,
    Shield,
    User,
    UserCheck,
    UserPlus,
    X,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { formatDateForInput } from '@/lib/utils';
import type {
    AvailableUserOption,
    Departement,
    EtablissementOption,
} from '@/types/personnel';

/**
 * Propriétés transmises à la page de création d'un personnel.
 */
interface CreatePersonnelPageProps {
    /** Liste des campus / établissements scolaires disponibles */
    etablissements: EtablissementOption[];
    /** Campus sélectionné par défaut selon le contexte */
    selectedEtablissement?: EtablissementOption | null;
    /** Liste des départements pédagogiques configurés */
    departements: Departement[];
    /** Comptes utilisateurs applicatifs sans fiche personnel liée */
    availableUsers: AvailableUserOption[];
    /** Noms des rôles Spatie disponibles dans le système */
    roles: string[];
}

/**
 * Fonctions types courantes pour le personnel scolaire.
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
 * Types de contrats de travail usuels dans l'enseignement.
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
 * Statuts administratifs applicables aux employés.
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
 * Page dédiée à la création et à l'enregistrement d'un nouveau membre du personnel.
 * Offre un environnement spacieux et ergonomique avec actions multiples :
 * - Annuler (retour à l'index)
 * - Enregistrer & Nouveau (création puis réinitialisation du formulaire pour le personnel suivant)
 * - Enregistrer & Retourner (création puis redirection vers la liste du personnel)
 */
export default function CreatePersonnel({
    etablissements,
    selectedEtablissement,
    departements,
    availableUsers,
    roles,
}: CreatePersonnelPageProps) {
    // Mode de gestion du compte d'accès utilisateur : 'create' | 'link' | 'none'
    const [accountMode, setAccountMode] = useState<'create' | 'link' | 'none'>(
        'create',
    );

    // Établissement par défaut
    const defaultEtablissementId =
        selectedEtablissement?.id ??
        (etablissements.length > 0 ? etablissements[0].id : '');

    // Formulaire Inertia de création
    const {
        data,
        setData,
        post,
        processing,
        errors,
        reset,
        clearErrors,
        transform,
    } = useForm({
        // 1. État Civil & Contact
        nom: '',
        prenom: '',
        sexe: 'M' as 'M' | 'F',
        date_naissance: '',
        lieu_naissance: '',
        telephone: '',
        telephone_secondaire: '',
        email: '',
        adresse: '',

        // 2. Affectation & Statut Professionnel
        etablissement_id: defaultEtablissementId,
        departement_id: '' as string | number,
        fonction_principale: 'Enseignant',
        type_contrat: 'CDI (Contrat à Durée Indéterminée)',
        date_embauche: formatDateForInput(new Date()),
        statut: 'Actif',

        // 3. Données RH & Qualification
        numero_cnps: '',
        diplome_plus_eleve: '',
        observations: '',

        // 4. Spécificités Pédagogiques Enseignant
        is_enseignant: true,
        specialite: '',
        volume_horaire_hebdo: 18,
        taux_horaire_vacation: '',

        // 5. Compte Utilisateur SYGES
        create_user_account: true,
        user_id: '' as string | number,
        user_login: '',
        user_email: '',
        user_password: '',
        user_role: 'enseignant',

        // 6. Action de redirection
        create_another: false,
    });

    /**
     * Génère automatiquement un identifiant (login) suggéré lors de la saisie du nom.
     *
     * @param {string} newNom Le nouveau nom saisi.
     */
    const handleNomChange = (newNom: string) => {
        setData((prev) => {
            const cleanNom = newNom
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]/g, '');
            const suggestedLogin = cleanNom
                ? `${cleanNom}${Math.floor(10 + Math.random() * 90)}`
                : '';

            return {
                ...prev,
                nom: newNom,
                user_login:
                    prev.user_login === '' ||
                    prev.user_login.startsWith(
                        prev.nom.toLowerCase().slice(0, 3),
                    )
                        ? suggestedLogin
                        : prev.user_login,
            };
        });
    };

    /**
     * Traitement de la soumission du formulaire selon l'intention utilisateur.
     *
     * @param {boolean} createAnother Indique si le formulaire doit être réaffiché après création.
     */
    const submitForm = (createAnother: boolean) => {
        transform((currentData) => ({
            ...currentData,
            create_another: createAnother,
        }));

        post('/administration/personnels', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Personnel enregistré avec succès !', {
                    description: createAnother
                        ? `${data.nom} a été ajouté. Le formulaire est réinitialisé pour renseigner le membre suivant.`
                        : `${data.nom} a été ajouté au registre du personnel.`,
                    position: 'top-right',
                    style: {
                        backgroundColor: '#10b981',
                        color: '#ffffff',
                        border: '1px solid #059669',
                    },
                });

                if (createAnother) {
                    reset();
                    clearErrors();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            },
            onError: () => {
                toast.error("Erreur lors de l'enregistrement", {
                    description:
                        'Veuillez vérifier les champs signalés en rouge.',
                    position: 'top-right',
                });
            },
        });
    };

    return (
        <>
            <Head title="Nouveau membre du personnel - Administration" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 pb-20 sm:p-6 lg:p-8">
                {/* EN-TÊTE DE PAGE AVEC NAVIGATION RETOUR ET BOUTONS D'ACTION */}
                <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                        <div className="text-muted-foreground mb-1 flex items-center gap-2 text-xs">
                            <Link
                                href="/administration/personnels"
                                className="hover:text-foreground inline-flex cursor-pointer items-center gap-1 font-medium transition-colors"
                            >
                                <ArrowLeft className="size-3.5" />
                                <span>Retour au registre du personnel</span>
                            </Link>
                        </div>
                        <h1 className="text-foreground flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
                            <div className="shrink-0 rounded-xl border border-teal-200 bg-teal-50 p-2 text-teal-600">
                                <Briefcase className="size-6" />
                            </div>
                            <span>Nouveau Membre du Personnel</span>
                        </h1>
                        <p className="text-muted-foreground text-xs sm:text-sm">
                            Renseignez la fiche administrative, contractuelle et
                            pédagogique. Vous pouvez simultanément créer un
                            compte d'accès à SYGES.
                        </p>
                    </div>

                    {/* ACTIONS RAPIDES DU HAUT RESPONSIVE */}
                    <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
                        <Button
                            type="button"
                            variant="outline"
                            asChild
                            className="h-9 w-full cursor-pointer text-xs sm:w-auto"
                        >
                            <Link href="/administration/personnels">
                                <X className="mr-1 size-3.5" />
                                Annuler
                            </Link>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={processing}
                            onClick={() => submitForm(true)}
                            className="h-9 w-full cursor-pointer border-teal-500/50 text-xs font-medium text-teal-700 hover:bg-teal-50 sm:w-auto"
                        >
                            <PlusCircle className="mr-1.5 size-4 text-teal-600" />
                            Enregistrer & Nouveau
                        </Button>

                        <Button
                            type="button"
                            disabled={processing}
                            onClick={() => submitForm(false)}
                            className="h-9 w-full cursor-pointer bg-teal-600 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 sm:w-auto"
                        >
                            <Check className="mr-1.5 size-4" />
                            {processing
                                ? 'Enregistrement...'
                                : 'Enregistrer & Retourner'}
                        </Button>
                    </div>
                </div>

                {/* FORMULAIRE DÉCOUPÉ EN CARTES SPÉCIALISÉES */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        submitForm(false);
                    }}
                    className="space-y-8"
                >
                    {/* SECTION 1 : ÉTAT CIVIL & COORDONNÉES */}
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        {/* En-tête de bloc avec bannière dégradée et badge thématique */}
                        <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-sky-100/70 to-slate-200/80 px-6 py-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-600 to-blue-700 font-bold text-white shadow-xs">
                                <User className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-slate-900">
                                    1. État Civil & Coordonnées de Contact
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Informations d'identité civile, date et lieu
                                    de naissance, et coordonnées officielles de
                                    l'employé.
                                </p>
                            </div>
                        </div>

                        {/* Corps du bloc État Civil (3 lignes max) */}
                        <div className="bg-card space-y-4 p-6">
                            {/* Ligne 1 : Nom, Prénom, Genre */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <Label
                                        htmlFor="nom"
                                        className="text-xs font-semibold"
                                    >
                                        Nom de famille{' '}
                                        <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="nom"
                                        required
                                        value={data.nom}
                                        onChange={(e) =>
                                            handleNomChange(e.target.value)
                                        }
                                        placeholder="ex: KOUASSI"
                                        className="mt-1 h-9 text-sm uppercase"
                                    />
                                    {errors.nom && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.nom}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label
                                        htmlFor="prenom"
                                        className="text-xs font-semibold"
                                    >
                                        Prénom(s)
                                    </Label>
                                    <Input
                                        id="prenom"
                                        value={data.prenom}
                                        onChange={(e) =>
                                            setData('prenom', e.target.value)
                                        }
                                        placeholder="ex: Jean-Marc"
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
                                        htmlFor="sexe"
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
                                            id="sexe"
                                            className="mt-1 h-9 text-sm"
                                        >
                                            <SelectValue placeholder="Choisir le genre" />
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
                                    {errors.sexe && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.sexe}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Ligne 2 : Date naissance, Lieu naissance, Téléphone principal */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <Label
                                        htmlFor="date_naissance"
                                        className="text-xs font-semibold"
                                    >
                                        Date de naissance
                                    </Label>
                                    <Input
                                        id="date_naissance"
                                        type="date"
                                        value={formatDateForInput(
                                            data.date_naissance,
                                        )}
                                        onChange={(e) =>
                                            setData(
                                                'date_naissance',
                                                e.target.value,
                                            )
                                        }
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.date_naissance && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.date_naissance}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label
                                        htmlFor="lieu_naissance"
                                        className="text-xs font-semibold"
                                    >
                                        Lieu de naissance
                                    </Label>
                                    <Input
                                        id="lieu_naissance"
                                        value={data.lieu_naissance}
                                        onChange={(e) =>
                                            setData(
                                                'lieu_naissance',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Yaoundé, Douala..."
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.lieu_naissance && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.lieu_naissance}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label
                                        htmlFor="telephone"
                                        className="text-xs font-semibold"
                                    >
                                        Téléphone principal{' '}
                                        <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="telephone"
                                        required
                                        value={data.telephone}
                                        onChange={(e) =>
                                            setData('telephone', e.target.value)
                                        }
                                        placeholder="ex: 699001122"
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.telephone && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.telephone}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Ligne 3 : Téléphone secondaire, Email, Adresse */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <Label
                                        htmlFor="telephone_secondaire"
                                        className="text-xs font-semibold"
                                    >
                                        Téléphone secondaire / WhatsApp
                                    </Label>
                                    <Input
                                        id="telephone_secondaire"
                                        value={data.telephone_secondaire}
                                        onChange={(e) =>
                                            setData(
                                                'telephone_secondaire',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: 677001122"
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.telephone_secondaire && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.telephone_secondaire}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label
                                        htmlFor="email"
                                        className="text-xs font-semibold"
                                    >
                                        Email personnel / de contact
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => {
                                            setData('email', e.target.value);
                                            if (
                                                accountMode === 'create' &&
                                                data.user_email === ''
                                            ) {
                                                setData(
                                                    'user_email',
                                                    e.target.value,
                                                );
                                            }
                                        }}
                                        placeholder="ex: jean.kouassi@syges.pro"
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.email && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.email}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label
                                        htmlFor="adresse"
                                        className="text-xs font-semibold"
                                    >
                                        Adresse géographique de résidence
                                    </Label>
                                    <Input
                                        id="adresse"
                                        value={data.adresse}
                                        onChange={(e) =>
                                            setData('adresse', e.target.value)
                                        }
                                        placeholder="ex: Quartier Bonapriso, Rue 12"
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.adresse && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.adresse}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 2 : AFFECTATION & STATUT PROFESSIONNEL (2 lignes max) */}
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        {/* En-tête de bloc avec bannière dégradée et badge thématique */}
                        <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-indigo-100/70 to-slate-200/80 px-6 py-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-700 font-bold text-white shadow-xs">
                                <Building2 className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-slate-900">
                                    2. Affectation Institutionnelle & Contrat de
                                    Travail
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Campus de rattachement, département
                                    académique, type de contrat, fonction
                                    administrative et statut.
                                </p>
                            </div>
                        </div>

                        {/* Corps du bloc Affectation & Contrat (2 lignes max) */}
                        <div className="bg-card space-y-4 p-6">
                            {/* Ligne 1 : Établissement, Département, Fonction principale */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="min-w-0">
                                    <Label
                                        htmlFor="etablissement_id"
                                        className="text-xs font-semibold"
                                    >
                                        Établissement / Campus d'affectation{' '}
                                        <span className="text-rose-500">*</span>
                                    </Label>
                                    <div className="mt-1">
                                        <SearchableSelect
                                            id="etablissement_id"
                                            options={etablissements.map(
                                                (etab) => ({
                                                    value: String(etab.id),
                                                    label: etab.nom,
                                                    description: etab.code
                                                        ? `Code : ${etab.code}`
                                                        : undefined,
                                                }),
                                            )}
                                            value={String(
                                                data.etablissement_id,
                                            )}
                                            onValueChange={(val) => {
                                                if (val)
                                                    setData(
                                                        'etablissement_id',
                                                        Number(val),
                                                    );
                                            }}
                                            placeholder="Sélectionner le campus"
                                            searchPlaceholder="Rechercher un établissement..."
                                            emptyMessage="Aucun établissement trouvé."
                                            className="h-9 text-sm font-normal"
                                        />
                                    </div>
                                    {errors.etablissement_id && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.etablissement_id}
                                        </p>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <Label
                                        htmlFor="departement_id"
                                        className="text-xs font-semibold"
                                    >
                                        Département pédagogique (discipline)
                                    </Label>
                                    <div className="mt-1">
                                        <SearchableSelect
                                            id="departement_id"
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
                                            className="h-9 text-sm font-normal"
                                        />
                                    </div>
                                    {errors.departement_id && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.departement_id}
                                        </p>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <Label
                                        htmlFor="fonction_principale"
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
                                                user_role: isTeacherFunction
                                                    ? 'enseignant'
                                                    : prev.user_role,
                                            }));
                                        }}
                                    >
                                        <SelectTrigger
                                            id="fonction_principale"
                                            className="mt-1 h-9 w-full min-w-0 text-sm"
                                        >
                                            <SelectValue placeholder="Choisir une fonction" />
                                        </SelectTrigger>
                                        <SelectContent className="max-w-[calc(100vw-2rem)]">
                                            {FONCTIONS_PREDEFINIES.map((f) => (
                                                <SelectItem key={f} value={f}>
                                                    {f}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.fonction_principale && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.fonction_principale}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Ligne 2 : Type de contrat, Date d'embauche, Statut administratif */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="min-w-0">
                                    <Label
                                        htmlFor="type_contrat"
                                        className="text-xs font-semibold"
                                    >
                                        Type de contrat de travail{' '}
                                        <span className="text-rose-500">*</span>
                                    </Label>
                                    <Select
                                        value={data.type_contrat}
                                        onValueChange={(val) =>
                                            setData('type_contrat', val)
                                        }
                                    >
                                        <SelectTrigger
                                            id="type_contrat"
                                            className="mt-1 h-9 w-full min-w-0 text-sm"
                                        >
                                            <SelectValue placeholder="Sélectionner le contrat" />
                                        </SelectTrigger>
                                        <SelectContent className="max-w-[calc(100vw-2rem)]">
                                            {TYPES_CONTRAT.map((c) => (
                                                <SelectItem
                                                    key={c}
                                                    value={c}
                                                    title={c}
                                                >
                                                    <span className="block max-w-xs truncate">
                                                        {c}
                                                    </span>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.type_contrat && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.type_contrat}
                                        </p>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <Label
                                        htmlFor="date_embauche"
                                        className="text-xs font-semibold"
                                    >
                                        Date de prise de service / Embauche{' '}
                                        <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="date_embauche"
                                        type="date"
                                        required
                                        value={formatDateForInput(
                                            data.date_embauche,
                                        )}
                                        onChange={(e) =>
                                            setData(
                                                'date_embauche',
                                                e.target.value,
                                            )
                                        }
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.date_embauche && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.date_embauche}
                                        </p>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <Label
                                        htmlFor="statut"
                                        className="text-xs font-semibold"
                                    >
                                        Statut administratif initial{' '}
                                        <span className="text-rose-500">*</span>
                                    </Label>
                                    <Select
                                        value={data.statut}
                                        onValueChange={(val) =>
                                            setData('statut', val)
                                        }
                                    >
                                        <SelectTrigger
                                            id="statut"
                                            className="mt-1 h-9 w-full min-w-0 text-sm"
                                        >
                                            <SelectValue placeholder="Sélectionner le statut" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {STATUTS_ADMIN.map((s) => (
                                                <SelectItem key={s} value={s}>
                                                    {s}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.statut && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.statut}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 3 : QUALIFICATION & PÉDAGOGIE */}
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        {/* En-tête de bloc avec bannière dégradée et badge thématique */}
                        <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-amber-100/70 to-slate-200/80 px-6 py-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-amber-500 to-orange-600 font-bold text-white shadow-xs">
                                <GraduationCap className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-slate-900">
                                    3. Qualification & Paramètres Pédagogiques
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Niveau académique certifié, immatriculation
                                    sociale, profil enseignant, volume horaire
                                    et taux de vacation.
                                </p>
                            </div>
                        </div>

                        {/* Corps du bloc Qualification & Pédagogie */}
                        <div className="bg-card space-y-6 p-6">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <Label
                                        htmlFor="diplome_plus_eleve"
                                        className="text-xs font-semibold"
                                    >
                                        Diplôme le plus élevé certifié
                                    </Label>
                                    <Input
                                        id="diplome_plus_eleve"
                                        value={data.diplome_plus_eleve}
                                        onChange={(e) =>
                                            setData(
                                                'diplome_plus_eleve',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: Master II, Doctorat, CAPES, BAC+5..."
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.diplome_plus_eleve && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.diplome_plus_eleve}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <Label
                                        htmlFor="numero_cnps"
                                        className="text-xs font-semibold"
                                    >
                                        N° de Sécurité Sociale / CNPS
                                    </Label>
                                    <Input
                                        id="numero_cnps"
                                        value={data.numero_cnps}
                                        onChange={(e) =>
                                            setData(
                                                'numero_cnps',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="ex: 1234567890"
                                        className="mt-1 h-9 text-sm"
                                    />
                                    {errors.numero_cnps && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.numero_cnps}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Option Enseignant */}
                            <div className="space-y-4 rounded-xl border border-indigo-200/60 bg-indigo-50/50 p-4">
                                <div className="flex items-center gap-2.5">
                                    <Checkbox
                                        id="is_enseignant"
                                        checked={data.is_enseignant}
                                        onCheckedChange={(checked) =>
                                            setData('is_enseignant', !!checked)
                                        }
                                    />
                                    <Label
                                        htmlFor="is_enseignant"
                                        className="text-foreground cursor-pointer text-xs font-semibold"
                                    >
                                        Ce membre du personnel est un enseignant
                                        (dispense des cours et des évaluations)
                                    </Label>
                                </div>

                                {data.is_enseignant && (
                                    <div className="grid grid-cols-1 gap-4 border-t border-indigo-200/50 pt-2 sm:grid-cols-3">
                                        <div>
                                            <Label
                                                htmlFor="specialite"
                                                className="text-xs font-semibold"
                                            >
                                                Discipline / Spécialité
                                                principale
                                            </Label>
                                            <Input
                                                id="specialite"
                                                value={data.specialite}
                                                onChange={(e) =>
                                                    setData(
                                                        'specialite',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="ex: Mathématiques, Sciences Physiques..."
                                                className="bg-background mt-1 h-9 text-sm"
                                            />
                                            {errors.specialite && (
                                                <p className="mt-1 text-xs text-rose-500">
                                                    {errors.specialite}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <Label
                                                htmlFor="volume_horaire_hebdo"
                                                className="text-xs font-semibold"
                                            >
                                                Volume horaire légal /
                                                contractuel (h/semaine)
                                            </Label>
                                            <Input
                                                id="volume_horaire_hebdo"
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.5"
                                                value={
                                                    data.volume_horaire_hebdo
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'volume_horaire_hebdo',
                                                        Number(e.target.value),
                                                    )
                                                }
                                                className="bg-background mt-1 h-9 text-sm"
                                            />
                                            {errors.volume_horaire_hebdo && (
                                                <p className="mt-1 text-xs text-rose-500">
                                                    {
                                                        errors.volume_horaire_hebdo
                                                    }
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <Label
                                                htmlFor="taux_horaire_vacation"
                                                className="text-xs font-semibold"
                                            >
                                                Taux horaire de vacation (FCFA /
                                                heure)
                                            </Label>
                                            <Input
                                                id="taux_horaire_vacation"
                                                type="number"
                                                min="0"
                                                step="100"
                                                value={
                                                    data.taux_horaire_vacation
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        'taux_horaire_vacation',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="ex: 5000 (optionnel)"
                                                className="bg-background mt-1 h-9 text-sm"
                                            />
                                            {errors.taux_horaire_vacation && (
                                                <p className="mt-1 text-xs text-rose-500">
                                                    {
                                                        errors.taux_horaire_vacation
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div>
                                <Label
                                    htmlFor="observations"
                                    className="text-xs font-semibold"
                                >
                                    Observations ou notes RH internes
                                </Label>
                                <Textarea
                                    id="observations"
                                    rows={3}
                                    value={data.observations}
                                    onChange={(
                                        e: React.ChangeEvent<HTMLTextAreaElement>,
                                    ) =>
                                        setData('observations', e.target.value)
                                    }
                                    placeholder="Mentions particulières, antécédents ou dispositions contractuelles spécifiques..."
                                    className="mt-1 text-xs"
                                />
                                {errors.observations && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.observations}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* SECTION 4 : COMPTE D'ACCÈS LOGICIEL SYGES */}
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        {/* En-tête de bloc avec bannière dégradée et badge thématique */}
                        <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-purple-100/70 to-slate-200/80 px-6 py-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-purple-600 to-indigo-700 font-bold text-white shadow-xs">
                                <KeyRound className="size-4" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-slate-900">
                                    4. Compte d'Accès Logiciel SYGES
                                </h2>
                                <p className="text-xs text-slate-600">
                                    Génération automatique des identifiants de
                                    connexion, attribution des rôles applicatifs
                                    et sécurité du compte.
                                </p>
                            </div>
                        </div>

                        {/* Corps du bloc Compte d'accès SYGES */}
                        <div className="bg-card space-y-6 p-6">
                            {/* Sélecteur de mode de compte */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAccountMode('create');
                                        setData('create_user_account', true);
                                        setData('user_id', '');
                                    }}
                                    className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                                        accountMode === 'create'
                                            ? 'border-purple-600 bg-purple-50/50 ring-1 ring-purple-600'
                                            : 'border-border hover:bg-muted/40'
                                    }`}
                                >
                                    <div className="text-foreground flex items-center gap-2 text-xs font-semibold">
                                        <UserPlus className="size-4 text-purple-600" />
                                        Créer un nouveau compte
                                    </div>
                                    <p className="text-muted-foreground mt-1 text-[11px]">
                                        Génère automatiquement les identifiants
                                        de connexion pour cet employé.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setAccountMode('link');
                                        setData('create_user_account', false);
                                    }}
                                    className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                                        accountMode === 'link'
                                            ? 'border-purple-600 bg-purple-50/50 ring-1 ring-purple-600'
                                            : 'border-border hover:bg-muted/40'
                                    }`}
                                >
                                    <div className="text-foreground flex items-center gap-2 text-xs font-semibold">
                                        <UserCheck className="size-4 text-purple-600" />
                                        Lier un compte existant
                                    </div>
                                    <p className="text-muted-foreground mt-1 text-[11px]">
                                        Associer la fiche à un compte
                                        utilisateur déjà présent dans
                                        l'application.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setAccountMode('none');
                                        setData('create_user_account', false);
                                        setData('user_id', '');
                                    }}
                                    className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                                        accountMode === 'none'
                                            ? 'border-slate-500 bg-slate-50/50 ring-1 ring-slate-500'
                                            : 'border-border hover:bg-muted/40'
                                    }`}
                                >
                                    <div className="text-foreground flex items-center gap-2 text-xs font-semibold">
                                        <Shield className="text-muted-foreground size-4" />
                                        Aucun compte d'accès
                                    </div>
                                    <p className="text-muted-foreground mt-1 text-[11px]">
                                        Personnel de service ou sans besoin de
                                        se connecter à SYGES.
                                    </p>
                                </button>
                            </div>

                            {/* Formulaire de création de compte utilisateur */}
                            {accountMode === 'create' && (
                                <div className="bg-muted/40 border-border animate-in fade-in-50 space-y-4 rounded-xl border p-4">
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <Label
                                                htmlFor="user_login"
                                                className="text-xs font-semibold"
                                            >
                                                Identifiant de connexion (Login)
                                            </Label>
                                            <Input
                                                id="user_login"
                                                value={data.user_login}
                                                onChange={(e) =>
                                                    setData(
                                                        'user_login',
                                                        e.target.value.toLowerCase(),
                                                    )
                                                }
                                                placeholder="Par défaut : matricule enseignant (ex: 26PLYCEXC0001)"
                                                className="mt-1 h-9 font-mono text-sm"
                                            />
                                            <p className="text-muted-foreground mt-1 text-[11px]">
                                                Si vous laissez vide, le login
                                                correspondra automatiquement au
                                                matricule de l'enseignant.
                                            </p>
                                            {errors.user_login && (
                                                <p className="mt-1 text-xs text-rose-500">
                                                    {errors.user_login}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <Label
                                                htmlFor="user_email"
                                                className="text-xs font-semibold"
                                            >
                                                Email de connexion au portail
                                            </Label>
                                            <Input
                                                id="user_email"
                                                type="email"
                                                value={data.user_email}
                                                onChange={(e) =>
                                                    setData(
                                                        'user_email',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Par défaut : email de contact ou auto-généré"
                                                className="mt-1 h-9 text-sm"
                                            />
                                            <p className="text-muted-foreground mt-1 text-[11px]">
                                                Optionnel : si vide, l'email de
                                                contact ou une adresse interne
                                                sera utilisée.
                                            </p>
                                            {errors.user_email && (
                                                <p className="mt-1 text-xs text-rose-500">
                                                    {errors.user_email}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <Label
                                                htmlFor="user_password"
                                                className="text-xs font-semibold"
                                            >
                                                Mot de passe initial
                                            </Label>
                                            <Input
                                                id="user_password"
                                                type="text"
                                                value={data.user_password}
                                                onChange={(e) =>
                                                    setData(
                                                        'user_password',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Par défaut : matricule de l'enseignant"
                                                className="mt-1 h-9 font-mono text-sm"
                                            />
                                            <p className="text-muted-foreground mt-1 text-[11px]">
                                                Si vous laissez vide, le mot de
                                                passe initial sera
                                                automatiquement le matricule de
                                                l'enseignant (ex:{' '}
                                                <code>26PLYCEXC0001</code>).
                                                L'utilisateur pourra le modifier
                                                depuis son compte.
                                            </p>
                                            {errors.user_password && (
                                                <p className="mt-1 text-xs text-rose-500">
                                                    {errors.user_password}
                                                </p>
                                            )}
                                        </div>

                                        <div className="min-w-0">
                                            <Label
                                                htmlFor="user_role"
                                                className="text-xs font-semibold"
                                            >
                                                Rôle d'habilitation SYGES
                                            </Label>
                                            <Select
                                                value={data.user_role}
                                                onValueChange={(val) =>
                                                    setData('user_role', val)
                                                }
                                            >
                                                <SelectTrigger
                                                    id="user_role"
                                                    className="mt-1 h-9 text-sm"
                                                >
                                                    <SelectValue placeholder="Choisir un rôle" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {roles.map((r) => (
                                                        <SelectItem
                                                            key={r}
                                                            value={r}
                                                        >
                                                            {r}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {errors.user_role && (
                                                <p className="mt-1 text-xs text-rose-500">
                                                    {errors.user_role}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Liaison avec un compte utilisateur existant */}
                            {accountMode === 'link' && (
                                <div className="bg-muted/40 border-border animate-in fade-in-50 min-w-0 space-y-3 rounded-xl border p-4">
                                    <Label
                                        htmlFor="user_id"
                                        className="text-xs font-semibold"
                                    >
                                        Sélectionnez le compte utilisateur SYGES
                                        à associer
                                    </Label>
                                    <SearchableSelect
                                        id="user_id"
                                        options={availableUsers.map((u) => ({
                                            value: String(u.id),
                                            label: u.name,
                                            description: `${u.login}${u.email ? ` · ${u.email}` : ''}`,
                                        }))}
                                        value={
                                            data.user_id
                                                ? String(data.user_id)
                                                : ''
                                        }
                                        onValueChange={(val) =>
                                            setData(
                                                'user_id',
                                                val ? Number(val) : '',
                                            )
                                        }
                                        placeholder="Choisir un compte utilisateur disponible"
                                        searchPlaceholder="Rechercher par nom, login ou email..."
                                        emptyMessage="Aucun compte utilisateur disponible non associé."
                                        className="h-9 text-sm font-normal"
                                    />
                                    {errors.user_id && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.user_id}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* BARRE D'ACTIONS INFÉRIEURE RESPONSIVE */}
                    <div className="border-border/60 flex flex-col-reverse items-stretch justify-between gap-3 border-t pt-6 sm:flex-row sm:items-center">
                        <Button
                            type="button"
                            variant="outline"
                            asChild
                            className="h-9 w-full cursor-pointer text-xs sm:w-auto"
                        >
                            <Link href="/administration/personnels">
                                <X className="mr-1.5 size-3.5" />
                                Annuler
                            </Link>
                        </Button>

                        <div className="flex w-full flex-col items-stretch gap-2.5 sm:w-auto sm:flex-row sm:items-center">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={processing}
                                onClick={() => submitForm(true)}
                                className="h-9 w-full cursor-pointer border-teal-500/50 text-xs font-medium text-teal-700 hover:bg-teal-50 sm:w-auto"
                            >
                                <PlusCircle className="mr-1.5 size-4 text-teal-600" />
                                Enregistrer & Nouveau
                            </Button>

                            <Button
                                type="submit"
                                disabled={processing}
                                className="h-9 w-full cursor-pointer bg-teal-600 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 sm:w-auto"
                            >
                                <Check className="mr-1.5 size-4" />
                                {processing
                                    ? 'Enregistrement...'
                                    : 'Enregistrer & Retourner'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}

/**
 * Fil d'Ariane (Breadcrumbs) pour la page de création d'un membre du personnel.
 */
CreatePersonnel.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Personnel & RH',
            href: '/administration/personnels',
        },
        {
            title: 'Nouveau Personnel',
            href: '/administration/personnels/create',
        },
    ],
};
