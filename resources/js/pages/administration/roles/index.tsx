import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Shield,
    ShieldCheck,
    Users,
    GraduationCap,
    FileSpreadsheet,
    CalendarRange,
    Settings,
    Plus,
    Trash2,
    Check,
    Search,
    AlertCircle,
    KeyRound,
    Lock,
    UserCheck,
    Crown,
    CheckCheck,
    CheckSquare,
    Square,
    ChevronDown,
    ChevronRight,
    Save,
    Info,
    School,
    Layers,
    BookOpen,
    Briefcase,
    Network,
    Award,
    Receipt,
    Wallet,
    Scale,
    Gavel,
    HeartHandshake,
    Clock,
    Calendar,
    MessageSquare,
    BarChart,
    Archive,
    RefreshCw,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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

/**
 * Représentation d'une permission individuelle issue de la base de données.
 *
 * @property {number} id - Identifiant numérique unique.
 * @property {string} name - Nom technique Spatie (ex: 'users.view').
 * @property {string} label - Libellé compréhensible pour l'utilisateur.
 * @property {string} description - Explication détaillée du droit conféré.
 */
export interface PermissionItem {
    id: number;
    name: string;
    label: string;
    description: string;
}

/**
 * Représentation d'un module regroupant plusieurs permissions scolaires.
 *
 * @property {string} id - Clé unique du module.
 * @property {string} name - Nom du module (ex: 'Utilisateurs & Profils').
 * @property {string} description - Courte description du domaine.
 * @property {string} icon - Nom de l'icône Lucide correspondante.
 * @property {PermissionItem[]} permissions - Liste des permissions associées.
 */
export interface PermissionModule {
    id: string;
    name: string;
    description: string;
    icon: string;
    permissions: PermissionItem[];
}

/**
 * Représentation d'un rôle dans le système SYGES.
 *
 * @property {number} id - Identifiant numérique du rôle.
 * @property {string} name - Identifiant technique (slug, ex: 'directeur-etudes').
 * @property {string} displayName - Libellé convivial (ex: 'Directeur des Études').
 * @property {boolean} isSystem - Vrai si le rôle est protégé (super-admin, admin).
 * @property {boolean} isSuperAdmin - Vrai si le rôle est le super-administrateur.
 * @property {number} usersCount - Nombre d'utilisateurs actuellement associés.
 * @property {number} permissionsCount - Nombre de permissions accordées.
 * @property {string[]} permissions - Tableau des noms de permissions accordées.
 * @property {string} [createdAt] - Date formatée de création.
 */
export interface RoleItem {
    id: number;
    name: string;
    displayName: string;
    isSystem: boolean;
    isSuperAdmin: boolean;
    usersCount: number;
    permissionsCount: number;
    permissions: string[];
    createdAt?: string;
}

/**
 * Propriétés transmises par Inertia depuis le contrôleur RolePermissionController.
 */
interface RolesPageProps {
    roles: RoleItem[];
    modules: PermissionModule[];
    totalPermissions: number;
    can?: {
        create?: boolean;
        edit?: boolean;
        delete?: boolean;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}

/**
 * Dictionnaire associant le nom de l'icône Lucide au composant React correspondant.
 */
const moduleIconMap: Record<string, React.ElementType> = {
    School,
    Layers,
    CalendarRange,
    BookOpen,
    GraduationCap,
    Briefcase,
    Network,
    FileSpreadsheet,
    Award,
    Receipt,
    Wallet,
    Scale,
    Gavel,
    HeartHandshake,
    CheckSquare,
    Clock,
    Calendar,
    MessageSquare,
    BarChart,
    Archive,
    Users,
    ShieldCheck,
    Settings,
    RefreshCw,
};

/**
 * Palette chromatique dédiée aux icônes de chaque bloc de permissions.
 * Permet une identification visuelle rapide et harmonieuse de chaque domaine métier.
 */
const moduleColorMap: Record<string, string> = {
    institution: 'bg-blue-50 text-blue-600 border-blue-200',
    structures: 'bg-sky-50 text-sky-600 border-sky-200',
    periodes: 'bg-cyan-50 text-cyan-600 border-cyan-200',
    matieres: 'bg-blue-50 text-blue-700 border-blue-200',
    eleves: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    personnels: 'bg-teal-50 text-teal-600 border-teal-200',
    attributions: 'bg-sky-50 text-sky-700 border-sky-200',
    evaluations: 'bg-amber-50 text-amber-600 border-amber-200',
    bulletins: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    finances: 'bg-green-50 text-green-600 border-green-200',
    depenses: 'bg-orange-50 text-orange-600 border-orange-200',
    discipline: 'bg-rose-50 text-rose-600 border-rose-200',
    conseil_discipline: 'bg-red-50 text-red-600 border-red-200',
    dispenses: 'bg-pink-50 text-pink-600 border-pink-200',
    competences_apc: 'bg-teal-50 text-teal-700 border-teal-200',
    progression: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    emplois_du_temps: 'bg-blue-50 text-blue-600 border-blue-200',
    communication: 'bg-sky-50 text-sky-600 border-sky-200',
    deliberations: 'bg-amber-50 text-amber-700 border-amber-200',
    archivage: 'bg-slate-100 text-slate-700 border-slate-300',
    users: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    roles: 'bg-orange-50 text-orange-700 border-orange-200',
    system: 'bg-slate-100 text-slate-700 border-slate-300',
};

/**
 * Page de gestion des Rôles et Permissions de SYGES.
 *
 * Adopte une ergonomie moderne "Master-Detail" en deux colonnes :
 * - Colonne gauche : Recherche et liste des rôles sur une seule colonne.
 * - Colonne droite : Configuration détaillée des permissions du rôle sélectionné,
 *   présentées par modules sous forme d'accordéons interactifs.
 * - Modale de création simplifiée : Demande uniquement le nom du rôle.
 *
 * @param {RolesPageProps} props - Données fournies par le contrôleur Inertia.
 * @returns {JSX.Element} L'interface de gestion des rôles.
 */
export default function RolesIndex({
    roles,
    modules,
    totalPermissions,
    can,
}: RolesPageProps) {
    const { flash } = usePage<{
        flash?: { success?: string | null; error?: string | null };
    }>().props;

    // Habilitations de l'utilisateur connecté
    const canCreate = can?.create ?? true;
    const canEdit = can?.edit ?? true;
    const canDelete = can?.delete ?? true;

    // Rôle actuellement sélectionné pour l'affichage et l'édition des permissions
    const [selectedRoleId, setSelectedRoleId] = useState<number>(
        roles[0]?.id ?? 1,
    );

    // État local des permissions pour le rôle sélectionné
    const [selectedPermissions, setSelectedPermissions] = useState<string[]>(
        [],
    );

    // État d'ouverture des accordéons de modules (par défaut tous repliés)
    const [openModules, setOpenModules] = useState<Record<string, boolean>>({});

    // Champ de recherche dans la liste des rôles
    const [searchQuery, setSearchQuery] = useState('');

    // Champ de recherche dans les permissions unitaires
    const [permissionSearch, setPermissionSearch] = useState('');

    // État pour la modale simplifiée de création de rôle
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    // Rôle ciblé par la modale de confirmation de suppression
    const [roleToDelete, setRoleToDelete] = useState<RoleItem | null>(null);

    // État d'enregistrement des permissions
    const [isSaving, setIsSaving] = useState(false);

    // Formulaire Inertia dédié à la création rapide d'un rôle
    const createForm = useForm<{ name: string }>({
        name: '',
    });

    /**
     * Retrouve l'objet complet du rôle actuellement sélectionné.
     */
    const currentRole = useMemo(() => {
        return roles.find((r) => r.id === selectedRoleId) || roles[0] || null;
    }, [roles, selectedRoleId]);

    /**
     * Initialise les permissions locales lors du changement de rôle sélectionné
     * ou lors de la mise à jour des rôles via les props Inertia.
     */
    useEffect(() => {
        if (currentRole) {
            setSelectedPermissions([...currentRole.permissions]);
        }
    }, [currentRole]);

    /**
     * Affiche les notifications Toast dès la réception des messages flash de session conformément aux règles SYGES.
     */
    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success, {
                position: 'top-right',
                className: 'bg-emerald-600 text-white border-none',
            });
        }
        if (flash?.error) {
            toast.error(flash.error, {
                position: 'top-right',
            });
        }
    }, [flash]);

    /**
     * Filtrage de la liste des rôles selon la saisie de l'utilisateur.
     */
    const filteredRoles = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return roles;

        return roles.filter(
            (role) =>
                role.displayName.toLowerCase().includes(query) ||
                role.name.toLowerCase().includes(query),
        );
    }, [roles, searchQuery]);

    /**
     * Filtrage des modules et permissions selon la saisie dans le champ de recherche de permissions.
     */
    const filteredModules = useMemo(() => {
        const query = permissionSearch.trim().toLowerCase();
        if (!query) return modules;

        return modules
            .map((m) => {
                const matched = m.permissions.filter(
                    (p) =>
                        p.name.toLowerCase().includes(query) ||
                        p.label.toLowerCase().includes(query) ||
                        p.description.toLowerCase().includes(query),
                );
                return {
                    ...m,
                    permissions: matched,
                };
            })
            .filter((m) => m.permissions.length > 0);
    }, [modules, permissionSearch]);

    /**
     * Calcul des métriques statistiques globales affichées en en-tête.
     */
    const stats = useMemo(() => {
        return {
            totalRoles: roles.length,
            totalPermissions,
            totalAssignedUsers: roles.reduce((acc, r) => acc + r.usersCount, 0),
            systemRoles: roles.filter((r) => r.isSystem).length,
        };
    }, [roles, totalPermissions]);

    /**
     * Détermine si des modifications de permissions n'ont pas encore été enregistrées.
     */
    const hasUnsavedChanges = useMemo(() => {
        if (!currentRole) return false;
        if (currentRole.isSuperAdmin) return false;

        const currentSorted = [...currentRole.permissions].sort();
        const selectedSorted = [...selectedPermissions].sort();

        if (currentSorted.length !== selectedSorted.length) return true;
        return currentSorted.some((p, i) => p !== selectedSorted[i]);
    }, [currentRole, selectedPermissions]);

    /**
     * Bascule l'état d'ouverture d'un accordéon de module.
     *
     * @param {string} moduleId - Identifiant unique du module.
     */
    const toggleModuleAccordion = (moduleId: string) => {
        setOpenModules((prev) => ({
            ...prev,
            [moduleId]: !prev[moduleId],
        }));
    };

    /**
     * Déplie ou replie simultanément l'ensemble des modules.
     */
    const toggleAllAccordions = (expand: boolean) => {
        const updated: Record<string, boolean> = {};
        modules.forEach((m) => {
            updated[m.id] = expand;
        });
        setOpenModules(updated);
    };

    /**
     * Coche ou décoche une permission individuelle pour le rôle courant.
     *
     * @param {string} permissionName - Identifiant technique de la permission.
     */
    const handleTogglePermission = (permissionName: string) => {
        if (currentRole?.isSuperAdmin) return;

        setSelectedPermissions((prev) =>
            prev.includes(permissionName)
                ? prev.filter((p) => p !== permissionName)
                : [...prev, permissionName],
        );
    };

    /**
     * Sélectionne ou désélectionne l'ensemble des permissions d'un module spécifique.
     *
     * @param {PermissionModule} module - Le module concerné.
     */
    const handleToggleModulePermissions = (module: PermissionModule) => {
        if (currentRole?.isSuperAdmin) return;

        const modulePermissionNames = module.permissions.map((p) => p.name);
        const allSelected = modulePermissionNames.every((p) =>
            selectedPermissions.includes(p),
        );

        if (allSelected) {
            // Décocher toutes les permissions du module
            setSelectedPermissions((prev) =>
                prev.filter((p) => !modulePermissionNames.includes(p)),
            );
        } else {
            // Ajouter toutes les permissions du module
            setSelectedPermissions((prev) =>
                Array.from(new Set([...prev, ...modulePermissionNames])),
            );
        }
    };

    /**
     * Coche ou décoche la totalité des permissions disponibles dans l'application.
     */
    const handleToggleAllGlobal = () => {
        if (currentRole?.isSuperAdmin) return;

        const allPermissionNames = modules.flatMap((m) =>
            m.permissions.map((p) => p.name),
        );
        const allSelected = allPermissionNames.every((p) =>
            selectedPermissions.includes(p),
        );

        if (allSelected) {
            setSelectedPermissions([]);
        } else {
            setSelectedPermissions(allPermissionNames);
        }
    };

    /**
     * Enregistre les permissions modifiées pour le rôle actuellement sélectionné.
     */
    const handleSavePermissions = () => {
        if (!currentRole || currentRole.isSuperAdmin) return;

        setIsSaving(true);
        router.put(
            `/administration/roles/${currentRole.id}`,
            {
                permissions: selectedPermissions,
            },
            {
                preserveScroll: true,
                onFinish: () => setIsSaving(false),
            },
        );
    };

    /**
     * Soumission du formulaire de création rapide d'un rôle.
     *
     * @param {React.FormEvent} e - Événement de soumission de formulaire.
     */
    const handleCreateRoleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        createForm.post('/administration/roles', {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                createForm.reset();
            },
        });
    };

    /**
     * Détermine le motif explicatif empêchant la suppression d'un rôle personnalisé.
     * Retourne `null` lorsque le rôle est supprimable (0 utilisateur et 0 permission).
     *
     * @param {RoleItem} role - Le rôle à évaluer.
     * @returns {string | null} Message de blocage affiché au survol ou `null` si supprimable.
     */
    const getDeleteBlockReason = (role: RoleItem): string | null => {
        const reasons: string[] = [];
        if (role.usersCount > 0) {
            reasons.push(
                `est attribué à ${role.usersCount} utilisateur${role.usersCount > 1 ? 's' : ''}`,
            );
        }
        if (role.permissionsCount > 0) {
            reasons.push(
                `possède ${role.permissionsCount} permission${role.permissionsCount > 1 ? 's' : ''}`,
            );
        }
        if (reasons.length === 0) return null;

        return `Suppression impossible : ce rôle ${reasons.join(' et ')}. Retirez d'abord ses affectations avant de le supprimer.`;
    };

    /**
     * Confirme et exécute la suppression du rôle ciblé.
     * Vérifie également qu'aucune erreur métier n'a été retournée avant de changer la sélection active.
     */
    const handleConfirmDelete = () => {
        if (!roleToDelete) return;

        router.delete(`/administration/roles/${roleToDelete.id}`, {
            onSuccess: (page) => {
                const pageFlash = (
                    page.props as { flash?: { error?: string | null } }
                ).flash;
                setRoleToDelete(null);

                // Ne basculer la sélection que si la suppression a bien abouti sans blocage métier
                if (!pageFlash?.error && selectedRoleId === roleToDelete.id) {
                    const fallback = roles.find(
                        (r) => r.id !== roleToDelete.id,
                    );
                    if (fallback) {
                        setSelectedRoleId(fallback.id);
                    }
                }
            },
        });
    };

    return (
        <>
            <Head title="Rôles & Permissions - Administration" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête principal : Titre, sous-titre et action de création responsive */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-foreground flex items-center gap-2.5 text-xl font-bold tracking-tight sm:gap-3 sm:text-2xl lg:text-3xl">
                            <ShieldCheck className="size-6 shrink-0 text-amber-500 sm:size-8" />
                            <span>Rôles & Permissions</span>
                        </h1>
                        <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
                            Sélectionnez un rôle à gauche pour configurer et
                            ajuster ses habilitations par module scolaire.
                        </p>
                    </div>

                    {canCreate && (
                        <Button
                            onClick={() => {
                                createForm.clearErrors();
                                createForm.reset();
                                setIsCreateModalOpen(true);
                            }}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground flex w-full cursor-pointer items-center gap-2 font-semibold shadow-sm sm:w-auto"
                        >
                            <Plus className="size-4 shrink-0" />
                            <span>Nouveau rôle</span>
                        </Button>
                    )}
                </div>

                {/* Synthèse statistique compacte et discrète avec grille responsive */}
                <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-4">
                    <div className="border-border/80 bg-card/70 hover:bg-card flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                            <Shield className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-muted-foreground truncate text-[11px] font-medium">
                                Total des Rôles
                            </p>
                            <p className="text-foreground mt-0.5 text-base leading-none font-bold tabular-nums">
                                {stats.totalRoles}
                            </p>
                        </div>
                    </div>

                    <div className="border-border/80 bg-card/70 hover:bg-card flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                            <KeyRound className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-muted-foreground truncate text-[11px] font-medium">
                                Permissions actives
                            </p>
                            <p className="text-foreground mt-0.5 text-base leading-none font-bold tabular-nums">
                                {stats.totalPermissions}
                            </p>
                        </div>
                    </div>

                    <div className="border-border/80 bg-card/70 hover:bg-card flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                            <Users className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-muted-foreground truncate text-[11px] font-medium">
                                Utilisateurs rattachés
                            </p>
                            <p className="text-foreground mt-0.5 text-base leading-none font-bold tabular-nums">
                                {stats.totalAssignedUsers}
                            </p>
                        </div>
                    </div>

                    <div className="border-border/80 bg-card/70 hover:bg-card flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600">
                            <Lock className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-muted-foreground truncate text-[11px] font-medium">
                                Rôles protégés
                            </p>
                            <p className="text-foreground mt-0.5 text-base leading-none font-bold tabular-nums">
                                {stats.systemRoles}
                            </p>
                        </div>
                    </div>
                </div>

                {/* DISPOSITION EN 2 COLONNES (MASTER-DETAIL) */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* ========================================================================= */}
                    {/* COLONNE GAUCHE (4 colonnes sur desktop) : Recherche & Liste des Rôles */}
                    {/* ========================================================================= */}
                    <div className="flex flex-col gap-4 lg:col-span-4">
                        {/* Zone de recherche */}
                        <div className="relative">
                            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                            <Input
                                placeholder="Rechercher un rôle..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-card pl-9"
                            />
                        </div>

                        {/* Liste complète des rôles sur toute la hauteur disponible, sans barre de défilement contraignante */}
                        <div className="flex flex-col gap-2.5">
                            {filteredRoles.map((role) => {
                                const isSelected = role.id === selectedRoleId;
                                const percent =
                                    totalPermissions > 0
                                        ? Math.round(
                                              (role.permissionsCount /
                                                  totalPermissions) *
                                                  100,
                                          )
                                        : 0;
                                // Un rôle personnalisé ne peut être supprimé que s'il n'a aucun utilisateur ni aucune permission
                                const deleteBlockReason =
                                    getDeleteBlockReason(role);
                                const canDeleteRole =
                                    !role.isSystem &&
                                    role.usersCount === 0 &&
                                    role.permissionsCount === 0 &&
                                    canDelete;

                                return (
                                    <div
                                        key={role.id}
                                        onClick={() =>
                                            setSelectedRoleId(role.id)
                                        }
                                        className={`group relative flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-all select-none ${
                                            isSelected
                                                ? 'bg-primary/5 border-primary ring-primary/40 shadow-xs ring-1'
                                                : 'bg-card border-border/80 hover:border-slate-300 hover:shadow-xs'
                                        }`}
                                    >
                                        {/* En-tête de la carte de rôle */}
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <div
                                                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                                        role.isSuperAdmin
                                                            ? 'bg-amber-500/10 text-amber-600'
                                                            : role.isSystem
                                                              ? 'bg-blue-500/10 text-blue-600'
                                                              : 'bg-emerald-500/10 text-emerald-600'
                                                    }`}
                                                >
                                                    {role.isSuperAdmin ? (
                                                        <Crown className="size-4" />
                                                    ) : (
                                                        <Shield className="size-4" />
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h3
                                                        className={`truncate text-sm font-bold ${
                                                            isSelected
                                                                ? 'text-primary'
                                                                : 'text-foreground'
                                                        }`}
                                                    >
                                                        {role.displayName}
                                                    </h3>
                                                    <p className="text-muted-foreground truncate font-mono text-[11px]">
                                                        {role.name}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Badge du type de rôle et indicateur actif intégré sans débordement */}
                                            <div className="flex shrink-0 items-center gap-1.5">
                                                {role.isSystem ? (
                                                    <Badge
                                                        variant="secondary"
                                                        className="shrink-0 text-[10px] font-semibold uppercase"
                                                    >
                                                        Système
                                                    </Badge>
                                                ) : (
                                                    <div className="flex shrink-0 items-center gap-1">
                                                        <Badge
                                                            variant="outline"
                                                            className="border-emerald-300 text-[10px] font-semibold text-emerald-700 uppercase"
                                                        >
                                                            Perso
                                                        </Badge>
                                                        {canDeleteRole ? (
                                                            <button
                                                                type="button"
                                                                onClick={(
                                                                    e,
                                                                ) => {
                                                                    e.stopPropagation();
                                                                    setRoleToDelete(
                                                                        role,
                                                                    );
                                                                }}
                                                                className="text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 cursor-pointer rounded p-1 transition-colors"
                                                                title="Supprimer ce rôle"
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </button>
                                                        ) : (
                                                            canDelete && (
                                                                <span
                                                                    onClick={(
                                                                        e,
                                                                    ) =>
                                                                        e.stopPropagation()
                                                                    }
                                                                    className="text-muted-foreground/35 cursor-not-allowed rounded p-1"
                                                                    title={
                                                                        deleteBlockReason ??
                                                                        'Suppression bloquée'
                                                                    }
                                                                    aria-label={
                                                                        deleteBlockReason ??
                                                                        'Suppression bloquée'
                                                                    }
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </span>
                                                            )
                                                        )}
                                                    </div>
                                                )}
                                                {isSelected && (
                                                    <span className="bg-primary text-primary-foreground hidden size-5 shrink-0 items-center justify-center rounded-full shadow-2xs lg:flex">
                                                        <ChevronRight className="size-3.5" />
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Statistiques et jauge de couverture */}
                                        <div className="text-muted-foreground flex items-center justify-between pt-1 text-xs">
                                            <span className="flex items-center gap-1 text-[11px] font-medium">
                                                <UserCheck className="size-3 text-slate-500" />
                                                {role.usersCount} utilisateur
                                                {role.usersCount > 1 ? 's' : ''}
                                            </span>
                                            <span className="text-foreground text-[11px] font-semibold tabular-nums">
                                                {role.permissionsCount} /{' '}
                                                {totalPermissions} ({percent}%)
                                            </span>
                                        </div>

                                        <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                            <div
                                                className={`h-full rounded-full transition-all duration-300 ${
                                                    percent === 100
                                                        ? 'bg-emerald-500'
                                                        : percent > 50
                                                          ? 'bg-amber-500'
                                                          : 'bg-blue-500'
                                                }`}
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}

                            {filteredRoles.length === 0 && (
                                <div className="bg-card rounded-xl border p-6 text-center">
                                    <AlertCircle className="text-muted-foreground/60 mx-auto mb-2 size-8" />
                                    <p className="text-foreground text-sm font-semibold">
                                        Aucun rôle trouvé
                                    </p>
                                    <p className="text-muted-foreground mt-1 text-xs">
                                        Modifiez votre recherche.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ========================================================================= */}
                    {/* COLONNE DROITE (8 colonnes sur desktop) : Permissions en Accordéons */}
                    {/* ========================================================================= */}
                    <div className="flex flex-col gap-4 lg:col-span-8">
                        {currentRole ? (
                            <Card className="border-border/80 shadow-xs">
                                {/* En-tête du panneau de détail */}
                                <CardHeader className="border-b p-5 pb-4">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                                                    currentRole.isSuperAdmin
                                                        ? 'border border-amber-500/20 bg-amber-500/10 text-amber-600'
                                                        : currentRole.isSystem
                                                          ? 'border border-blue-500/20 bg-blue-500/10 text-blue-600'
                                                          : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
                                                }`}
                                            >
                                                {currentRole.isSuperAdmin ? (
                                                    <Crown className="size-6" />
                                                ) : (
                                                    <ShieldCheck className="size-6" />
                                                )}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <CardTitle className="text-lg font-bold sm:text-xl">
                                                        {
                                                            currentRole.displayName
                                                        }
                                                    </CardTitle>
                                                    {currentRole.isSystem ? (
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[10px] font-semibold uppercase"
                                                        >
                                                            Système
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="outline"
                                                            className="border-emerald-300 text-[10px] font-semibold text-emerald-700 uppercase"
                                                        >
                                                            Personnalisé
                                                        </Badge>
                                                    )}
                                                </div>
                                                <CardDescription className="mt-0.5 text-xs">
                                                    {currentRole.isSuperAdmin
                                                        ? 'Toutes les permissions sont accordées de façon permanente.'
                                                        : `${selectedPermissions.length} permission(s) sélectionnée(s) sur un total de ${totalPermissions}.`}
                                                </CardDescription>
                                            </div>
                                        </div>

                                        {/* Bouton d'enregistrement principal (affiché uniquement si modification autorisée) */}
                                        {!currentRole.isSuperAdmin &&
                                            canEdit && (
                                                <Button
                                                    onClick={
                                                        handleSavePermissions
                                                    }
                                                    disabled={
                                                        isSaving ||
                                                        !hasUnsavedChanges
                                                    }
                                                    className={`flex cursor-pointer items-center gap-2 self-start font-semibold sm:self-auto ${
                                                        hasUnsavedChanges
                                                            ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm'
                                                            : 'opacity-60'
                                                    }`}
                                                >
                                                    {isSaving ? (
                                                        <span className="flex items-center gap-1.5">
                                                            <span className="border-primary-foreground size-3.5 animate-spin rounded-full border-2 border-t-transparent" />
                                                            Enregistrement...
                                                        </span>
                                                    ) : (
                                                        <span className="flex items-center gap-1.5">
                                                            <Save className="size-4" />
                                                            {hasUnsavedChanges
                                                                ? 'Enregistrer les modifications'
                                                                : 'Permissions à jour'}
                                                        </span>
                                                    )}
                                                </Button>
                                            )}
                                    </div>

                                    {/* Barre d'actions globales (Tout cocher, Tout déplier/replier) */}
                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
                                        {!currentRole.isSuperAdmin &&
                                            canEdit && (
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={
                                                            handleToggleAllGlobal
                                                        }
                                                        className="flex h-7 cursor-pointer items-center gap-1.5 text-xs"
                                                    >
                                                        <CheckCheck className="size-3.5" />
                                                        {selectedPermissions.length ===
                                                        totalPermissions
                                                            ? 'Tout désélectionner'
                                                            : 'Tout sélectionner'}
                                                    </Button>

                                                    {hasUnsavedChanges && (
                                                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-600">
                                                            <Info className="size-3" />
                                                            Modifications en
                                                            attente
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                        <div className="text-muted-foreground ml-auto flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleAllAccordions(true)
                                                }
                                                className="hover:text-foreground hover:bg-muted cursor-pointer rounded px-2 py-1 text-[11px] font-medium transition-colors"
                                            >
                                                Tout déplier
                                            </button>
                                            <span>·</span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleAllAccordions(false)
                                                }
                                                className="hover:text-foreground hover:bg-muted cursor-pointer rounded px-2 py-1 text-[11px] font-medium transition-colors"
                                            >
                                                Tout replier
                                            </button>
                                        </div>
                                    </div>
                                </CardHeader>

                                {/* Corps du panneau : Liste des Accordéons par Module Scolaire */}
                                <CardContent className="flex flex-col gap-4 p-5">
                                    {/* Champ de recherche rapide de permissions */}
                                    <div className="relative">
                                        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                        <Input
                                            placeholder="Filtrer les permissions (ex: supprimer, classe, note, caisse, bulletin)..."
                                            value={permissionSearch}
                                            onChange={(e) =>
                                                setPermissionSearch(
                                                    e.target.value,
                                                )
                                            }
                                            className="bg-card border-border/80 h-9 pr-16 pl-9 text-xs"
                                        />
                                        {permissionSearch && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPermissionSearch('')
                                                }
                                                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-xs font-medium"
                                            >
                                                Effacer
                                            </button>
                                        )}
                                    </div>

                                    {filteredModules.map((module) => {
                                        const IconComp =
                                            moduleIconMap[module.icon] ||
                                            Shield;
                                        const isOpen =
                                            Boolean(openModules[module.id]) ||
                                            Boolean(permissionSearch.trim());

                                        // Calcul du nombre de permissions sélectionnées dans ce module
                                        const selectedInModule =
                                            currentRole.isSuperAdmin
                                                ? module.permissions.length
                                                : module.permissions.filter(
                                                      (p) =>
                                                          selectedPermissions.includes(
                                                              p.name,
                                                          ),
                                                  ).length;
                                        const allInModuleSelected =
                                            selectedInModule ===
                                            module.permissions.length;

                                        return (
                                            <div
                                                key={module.id}
                                                className="border-border/80 bg-card overflow-hidden rounded-xl border transition-all"
                                            >
                                                {/* En-tête de l'accordéon (Cliquable pour déplier/replier) */}
                                                <div
                                                    onClick={() =>
                                                        toggleModuleAccordion(
                                                            module.id,
                                                        )
                                                    }
                                                    className="bg-muted/20 hover:bg-muted/40 flex cursor-pointer items-center justify-between p-3.5 transition-colors select-none"
                                                >
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <div
                                                            className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${
                                                                moduleColorMap[
                                                                    module.id
                                                                ] ||
                                                                'border-slate-200 bg-slate-100 text-slate-600'
                                                            }`}
                                                        >
                                                            <IconComp className="size-4" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2">
                                                                <h4 className="text-foreground text-sm font-bold">
                                                                    {
                                                                        module.name
                                                                    }
                                                                </h4>
                                                                <Badge
                                                                    variant={
                                                                        allInModuleSelected
                                                                            ? 'default'
                                                                            : 'secondary'
                                                                    }
                                                                    className="text-[10px] font-semibold"
                                                                >
                                                                    {
                                                                        selectedInModule
                                                                    }{' '}
                                                                    /{' '}
                                                                    {
                                                                        module
                                                                            .permissions
                                                                            .length
                                                                    }
                                                                </Badge>
                                                            </div>
                                                            <p className="text-muted-foreground mt-0.5 truncate text-xs">
                                                                {
                                                                    module.description
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="ml-3 flex shrink-0 items-center gap-2">
                                                        {!currentRole.isSuperAdmin &&
                                                            canEdit && (
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.stopPropagation();
                                                                        handleToggleModulePermissions(
                                                                            module,
                                                                        );
                                                                    }}
                                                                    className="text-muted-foreground hover:text-foreground h-7 cursor-pointer px-2 text-xs"
                                                                >
                                                                    {allInModuleSelected ? (
                                                                        <Square className="mr-1 size-3.5" />
                                                                    ) : (
                                                                        <CheckSquare className="mr-1 size-3.5" />
                                                                    )}
                                                                    {allInModuleSelected
                                                                        ? 'Aucun'
                                                                        : 'Tous'}
                                                                </Button>
                                                            )}

                                                        <div className="text-muted-foreground/70 p-1">
                                                            {isOpen ? (
                                                                <ChevronDown className="size-4" />
                                                            ) : (
                                                                <ChevronRight className="size-4" />
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Contenu dépliable : Grille des permissions du module */}
                                                {isOpen && (
                                                    <div className="bg-card/60 border-t p-4 pt-3">
                                                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                                            {module.permissions.map(
                                                                (
                                                                    permission,
                                                                ) => {
                                                                    const isChecked =
                                                                        currentRole.isSuperAdmin ||
                                                                        selectedPermissions.includes(
                                                                            permission.name,
                                                                        );

                                                                    return (
                                                                        <div
                                                                            key={
                                                                                permission.id
                                                                            }
                                                                            onClick={() =>
                                                                                canEdit &&
                                                                                !currentRole.isSuperAdmin &&
                                                                                handleTogglePermission(
                                                                                    permission.name,
                                                                                )
                                                                            }
                                                                            className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-all select-none ${
                                                                                canEdit &&
                                                                                !currentRole.isSuperAdmin
                                                                                    ? 'cursor-pointer'
                                                                                    : 'cursor-default'
                                                                            } ${
                                                                                isChecked
                                                                                    ? 'bg-primary/10 border-primary ring-primary/20 shadow-xs ring-1'
                                                                                    : 'bg-card border-border/70 hover:bg-muted/30 hover:border-slate-400'
                                                                            }`}
                                                                        >
                                                                            <Checkbox
                                                                                checked={
                                                                                    isChecked
                                                                                }
                                                                                disabled={
                                                                                    currentRole.isSuperAdmin
                                                                                }
                                                                                className={`pointer-events-none mt-0.5 shrink-0 ${
                                                                                    !isChecked
                                                                                        ? 'border-slate-400'
                                                                                        : ''
                                                                                }`}
                                                                            />
                                                                            <div className="min-w-0 flex-1">
                                                                                <span
                                                                                    className={`block text-xs leading-snug select-none ${
                                                                                        isChecked
                                                                                            ? 'text-foreground font-semibold'
                                                                                            : 'text-foreground/90 font-medium'
                                                                                    }`}
                                                                                >
                                                                                    {
                                                                                        permission.label
                                                                                    }
                                                                                </span>
                                                                                {permission.description && (
                                                                                    <span
                                                                                        className="text-muted-foreground mt-0.5 line-clamp-2 block text-[10px] leading-tight"
                                                                                        title={
                                                                                            permission.description
                                                                                        }
                                                                                    >
                                                                                        {
                                                                                            permission.description
                                                                                        }
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                },
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {filteredModules.length === 0 && (
                                        <div className="bg-card rounded-xl border p-8 text-center">
                                            <AlertCircle className="text-muted-foreground/60 mx-auto mb-2 size-8" />
                                            <p className="text-foreground text-sm font-semibold">
                                                Aucune permission trouvée
                                            </p>
                                            <p className="text-muted-foreground mt-1 text-xs">
                                                Aucune permission ne correspond
                                                au filtre « {permissionSearch}{' '}
                                                ».
                                            </p>
                                        </div>
                                    )}

                                    {/* Bouton d'enregistrement secondaire en bas de page (affiché uniquement si modification autorisée) */}
                                    {!currentRole.isSuperAdmin && canEdit && (
                                        <div className="flex justify-end border-t pt-3">
                                            <Button
                                                onClick={handleSavePermissions}
                                                disabled={
                                                    isSaving ||
                                                    !hasUnsavedChanges
                                                }
                                                className={`flex cursor-pointer items-center gap-2 font-semibold ${
                                                    hasUnsavedChanges
                                                        ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm'
                                                        : 'opacity-60'
                                                }`}
                                            >
                                                {isSaving ? (
                                                    <span className="flex items-center gap-1.5">
                                                        <span className="border-primary-foreground size-3.5 animate-spin rounded-full border-2 border-t-transparent" />
                                                        Enregistrement...
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1.5">
                                                        <Save className="size-4" />
                                                        Enregistrer les
                                                        permissions
                                                    </span>
                                                )}
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="bg-card rounded-2xl border p-12 text-center">
                                <Shield className="text-muted-foreground/50 mx-auto mb-3 size-12" />
                                <h3 className="text-foreground text-lg font-semibold">
                                    Aucun rôle sélectionné
                                </h3>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    Veuillez cliquer sur un rôle dans la colonne
                                    de gauche pour afficher ses permissions.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ========================================================================= */}
            {/* MODALE SIMPLIFIÉE DE CRÉATION DE RÔLE (Nom uniquement)                    */}
            {/* ========================================================================= */}
            <Dialog
                open={isCreateModalOpen}
                onOpenChange={setIsCreateModalOpen}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-3">
                            <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                <Plus className="size-5" />
                            </div>
                            <div>
                                <DialogTitle className="text-lg font-bold">
                                    Créer un nouveau rôle
                                </DialogTitle>
                                <DialogDescription className="text-muted-foreground mt-0.5 text-xs">
                                    Donnez un nom au nouveau rôle. Vous pourrez
                                    ensuite lui assigner ses permissions dans la
                                    colonne de droite.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <form
                        onSubmit={handleCreateRoleSubmit}
                        className="space-y-4 pt-2"
                    >
                        <div className="space-y-2">
                            <Label
                                htmlFor="create-role-name"
                                className="text-sm font-semibold"
                            >
                                Nom du rôle{' '}
                                <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="create-role-name"
                                type="text"
                                autoFocus
                                placeholder="Ex: Surveillant Général, Comptable, Censeur..."
                                value={createForm.data.name}
                                onChange={(e) =>
                                    createForm.setData('name', e.target.value)
                                }
                                className="bg-card"
                            />
                            {createForm.errors.name && (
                                <p className="text-destructive text-xs font-medium">
                                    {createForm.errors.name}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="flex-col gap-2 pt-2 sm:flex-row">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCreateModalOpen(false)}
                                className="w-full cursor-pointer sm:w-auto"
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    createForm.processing ||
                                    !createForm.data.name.trim()
                                }
                                className="bg-primary hover:bg-primary/90 text-primary-foreground w-full cursor-pointer font-semibold sm:w-auto"
                            >
                                {createForm.processing ? (
                                    <span className="flex items-center gap-1.5">
                                        <span className="border-primary-foreground size-3.5 animate-spin rounded-full border-2 border-t-transparent" />
                                        Création...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1.5">
                                        <Check className="size-4" />
                                        Créer le rôle
                                    </span>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ========================================================================= */}
            {/* MODALE DE CONFIRMATION DE SUPPRESSION DE RÔLE                             */}
            {/* ========================================================================= */}
            <Dialog
                open={!!roleToDelete}
                onOpenChange={(open) => !open && setRoleToDelete(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-3">
                            <div className="bg-destructive/10 text-destructive border-destructive/20 flex size-10 items-center justify-center rounded-xl border">
                                <Trash2 className="size-5" />
                            </div>
                            <div>
                                <DialogTitle className="text-lg font-bold">
                                    Confirmer la suppression
                                </DialogTitle>
                                <DialogDescription className="text-muted-foreground mt-0.5 text-xs">
                                    Cette opération est irréversible et
                                    supprimera le profil d'accès.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="text-foreground py-2 text-sm">
                        Êtes-vous certain de vouloir supprimer définitivement le
                        rôle{' '}
                        <strong className="text-foreground font-semibold">
                            « {roleToDelete?.displayName} »
                        </strong>{' '}
                        ?
                    </div>

                    <DialogFooter className="flex-col gap-2 sm:flex-row">
                        <Button
                            variant="outline"
                            onClick={() => setRoleToDelete(null)}
                            className="w-full cursor-pointer sm:w-auto"
                        >
                            Annuler
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmDelete}
                            className="w-full cursor-pointer sm:w-auto"
                        >
                            Supprimer définitivement
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Configuration du fil d'Ariane (Breadcrumbs) pour la page Rôles & Permissions.
 */
RolesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Rôles & Permissions',
            href: '/administration/roles',
        },
    ],
};
