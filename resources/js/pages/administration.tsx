import { Head, Link } from '@inertiajs/react';
import {
    Archive,
    School,
    Users,
    ShieldCheck,
    GraduationCap,
    BookOpen,
    CalendarRange,
    Briefcase,
    Layers,
    FileSpreadsheet,
    ChevronRight,
    CreditCard,
    Edit3,
    FileText,
    Wallet,
    ShieldAlert,
    CalendarDays,
    MessageSquare,
    Award,
    BarChart3,
    RefreshCw,
    Image as ImageIcon,
} from 'lucide-react';
import { useTranslation } from '@/contexts/language-context';
import { usePermission } from '@/hooks/use-permission';

/**
 * Type définissant un module administratif affiché dans la grille.
 *
 * @property {string} titleKey - Clé de traduction du titre principal du module.
 * @property {string} descKey - Clé de traduction de la description du module.
 * @property {React.ElementType} icon - Icône Lucide représentative.
 * @property {string} color - Classes CSS de couleur de l'icône.
 * @property {string} bgColor - Classes CSS de fond du conteneur de l'icône.
 * @property {string} [href] - Lien de navigation optionnel.
 * @property {string} [permission] - Permission Spatie requise pour l'affichage.
 */
/**
 * Type définissant un module administratif affiché dans la grille.
 *
 * @property {string} titleKey - Clé de traduction du titre principal du module.
 * @property {string} descKey - Clé de traduction de la description du module.
 * @property {React.ElementType} icon - Icône Lucide représentative.
 * @property {string} color - Classes CSS de couleur de l'icône.
 * @property {string} bgColor - Classes CSS de fond du conteneur de l'icône.
 * @property {string} [href] - Lien de navigation optionnel.
 * @property {string} [permission] - Permission Spatie requise pour l'affichage.
 * @property {string} category - Pôle d'activité et ordre de priorité opérationnelle.
 */
type AdminModule = {
    titleKey: string;
    descKey: string;
    icon: React.ElementType;
    color: string;
    bgColor: string;
    href?: string;
    permission?: string;
    superAdminOnly?: boolean;
    category: string;
};

/**
 * Configuration ordonnée par priorité structurelle et chronologique des modules administratifs de SYGES.
 *
 * Hiérarchie chronologique et structurelle de mise en place :
 * 1. FONDATIONS & STRUCTURE (Structure & Campus, Années & Périodes, Matières & Coeffs)
 * 2. PERSONNEL & ENSEIGNEMENT (Personnel & RH, Attribution des Cours, Emplois du Temps)
 * 3. VIE SCOLAIRE & ÉLÈVES (Inscriptions, Finances & Tarifs, Guichet & Scolarités, Discipline & Absences)
 * 4. PÉDAGOGIE & ÉVALUATIONS (Saisie des Notes, Bulletins Scolaires, Délibérations)
 * 5. PILOTAGE & DIFFUSION (Statistiques & Rapports, Communication SMS)
 * 6. SÉCURITÉ & SYSTÈME (Comptes Utilisateurs, Rôles & Permissions)
 */
const adminModules: AdminModule[] = [
    // -------------------------------------------------------------
    // PÔLE 1 : FONDATIONS & STRUCTURE (Priorité 1 - Socle d'amorçage)
    // -------------------------------------------------------------
    {
        titleKey: 'admin.institution_title',
        descKey: 'admin.institution_desc',
        icon: School,
        color: 'text-emerald-600',
        bgColor: 'bg-emerald-50 border border-emerald-100',
        href: '/administration/institution',
        permission: 'institutions.view',
        category: 'Fondations & Structure',
    },
    {
        titleKey: 'admin.login_appearance_title',
        descKey: 'admin.login_appearance_desc',
        icon: ImageIcon,
        color: 'text-sky-600',
        bgColor: 'bg-sky-50 border border-sky-100',
        href: '/administration/institution/login-appearance',
        permission: 'institutions.edit',
        category: 'Fondations & Structure',
    },
    {
        titleKey: 'admin.periodes_title',
        descKey: 'admin.periodes_desc',
        icon: CalendarRange,
        color: 'text-teal-600',
        bgColor: 'bg-teal-50 border border-teal-100',
        href: '/administration/periodes',
        permission: 'periodes.view',
        category: 'Fondations & Structure',
    },
    {
        titleKey: 'admin.matieres_title',
        descKey: 'admin.matieres_desc',
        icon: BookOpen,
        color: 'text-purple-600',
        bgColor: 'bg-purple-50 border border-purple-100',
        href: '/administration/matieres',
        permission: 'matieres.view',
        category: 'Fondations & Structure',
    },

    // -------------------------------------------------------------
    // PÔLE 2 : PERSONNEL & ENSEIGNEMENT (Priorité 2 - RH & Enseignement)
    // -------------------------------------------------------------
    {
        titleKey: 'admin.personnels_title',
        descKey: 'admin.personnels_desc',
        icon: Briefcase,
        color: 'text-cyan-600',
        bgColor: 'bg-cyan-50 border border-cyan-100',
        href: '/administration/personnels',
        permission: 'personnels.view',
        category: 'Personnel & Enseignement',
    },
    {
        titleKey: 'admin.attributions_title',
        descKey: 'admin.attributions_desc',
        icon: Layers,
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-50 border border-indigo-100',
        href: '/administration/attributions',
        permission: 'attributions.view',
        category: 'Personnel & Enseignement',
    },
    {
        titleKey: 'admin.emplois_du_temps_title',
        descKey: 'admin.emplois_du_temps_desc',
        icon: CalendarDays,
        color: 'text-violet-600',
        bgColor: 'bg-violet-50 border border-violet-100',
        href: '/administration/emplois-du-temps',
        permission: 'emplois_du_temps.view',
        category: 'Personnel & Enseignement',
    },

    // -------------------------------------------------------------
    // PÔLE 3 : VIE SCOLAIRE & ÉLÈVES (Priorité 3 - Admissions & Gestion)
    // -------------------------------------------------------------
    {
        titleKey: 'admin.eleves_title',
        descKey: 'admin.eleves_desc',
        icon: GraduationCap,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50 border border-blue-100',
        href: '/administration/eleves',
        permission: 'eleves.view',
        category: 'Vie Scolaire & Élèves',
    },
    {
        titleKey: 'admin.finances_title',
        descKey: 'admin.finances_desc',
        icon: Wallet,
        color: 'text-teal-600',
        bgColor: 'bg-teal-50 border border-teal-100',
        href: '/administration/finances',
        permission: 'finances.view',
        category: 'Vie Scolaire & Élèves',
    },
    {
        titleKey: 'admin.guichet_scolarites_title',
        descKey: 'admin.guichet_scolarites_desc',
        icon: CreditCard,
        color: 'text-emerald-600',
        bgColor: 'bg-emerald-50 border border-emerald-100',
        href: '/administration/finances/scolarites',
        permission: 'finances.view',
        category: 'Vie Scolaire & Élèves',
    },
    {
        titleKey: 'admin.discipline_title',
        descKey: 'admin.discipline_desc',
        icon: ShieldAlert,
        color: 'text-red-600',
        bgColor: 'bg-red-50 border border-red-100',
        href: '/administration/discipline',
        permission: 'discipline.view',
        category: 'Vie Scolaire & Élèves',
    },
    {
        titleKey: 'admin.archivage_title',
        descKey: 'admin.archivage_desc',
        icon: Archive,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50 border border-amber-100',
        href: '/administration/archivage',
        permission: 'eleves.view',
        category: 'Vie Scolaire & Élèves',
    },

    // -------------------------------------------------------------
    // PÔLE 4 : PÉDAGOGIE & ÉVALUATIONS (Priorité 4 - Évaluations & Notes)
    // -------------------------------------------------------------
    {
        titleKey: 'admin.notes_title',
        descKey: 'admin.notes_desc',
        icon: Edit3,
        color: 'text-rose-600',
        bgColor: 'bg-rose-50 border border-rose-100',
        href: '/administration/notes',
        permission: 'notes.view',
        category: 'Pédagogie & Évaluations',
    },
    {
        titleKey: 'admin.releves_notes_title',
        descKey: 'admin.releves_notes_desc',
        icon: FileSpreadsheet,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50 border border-amber-100',
        href: '/administration/notes/releves',
        permission: 'releves_notes.view',
        category: 'Pédagogie & Évaluations',
    },
    {
        titleKey: 'admin.bulletins_title',
        descKey: 'admin.bulletins_desc',
        icon: FileText,
        color: 'text-sky-600',
        bgColor: 'bg-sky-50 border border-sky-100',
        href: '/administration/bulletins',
        permission: 'bulletins.view',
        category: 'Pédagogie & Évaluations',
    },
    {
        titleKey: 'admin.progression_title',
        descKey: 'admin.progression_desc',
        icon: BookOpen,
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-50 border border-indigo-100',
        href: '/administration/progression-pedagogique',
        permission: 'progression.view',
        category: 'Pédagogie & Évaluations',
    },
    {
        titleKey: 'admin.deliberations_title',
        descKey: 'admin.deliberations_desc',
        icon: Award,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50 border border-amber-100',
        href: '/administration/deliberations',
        permission: 'deliberations.view',
        category: 'Pédagogie & Évaluations',
    },

    // -------------------------------------------------------------
    // PÔLE 5 : PILOTAGE & DIFFUSION (Priorité 5 - Décisionnel & Relations)
    // -------------------------------------------------------------
    {
        titleKey: 'admin.statistiques_title',
        descKey: 'admin.statistiques_desc',
        icon: BarChart3,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50 border border-blue-100',
        href: '/administration/statistiques',
        permission: 'statistiques.view',
        category: 'Pilotage & Diffusion',
    },
    {
        titleKey: 'admin.communication_title',
        descKey: 'admin.communication_desc',
        icon: MessageSquare,
        color: 'text-green-600',
        bgColor: 'bg-green-50 border border-green-100',
        href: '/administration/communication',
        permission: 'communication.view',
        category: 'Pilotage & Diffusion',
    },

    // -------------------------------------------------------------
    // PÔLE 6 : SÉCURITÉ & SYSTÈME (Priorité 6 - Administration technique)
    // -------------------------------------------------------------
    {
        titleKey: 'admin.users_title',
        descKey: 'admin.users_desc',
        icon: Users,
        color: 'text-orange-600',
        bgColor: 'bg-orange-50 border border-orange-100',
        href: '/administration/users',
        permission: 'users.view',
        category: 'Sécurité & Système',
    },
    {
        titleKey: 'admin.roles_title',
        descKey: 'admin.roles_desc',
        icon: ShieldCheck,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50 border border-amber-100',
        href: '/administration/roles',
        permission: 'roles.view',
        category: 'Sécurité & Système',
    },
    {
        titleKey: 'admin.system_update_title',
        descKey: 'admin.system_update_desc',
        icon: RefreshCw,
        color: 'text-sky-600',
        bgColor: 'bg-sky-50 border border-sky-100',
        href: '/administration/system-update',
        permission: 'system.update',
        superAdminOnly: true,
        category: 'Sécurité & Système',
    },
];

/**
 * Ordre défini des pôles opérationnels pour regrouper visuellement les modules.
 */
const CATEGORY_ORDER = [
    'Fondations & Structure',
    'Personnel & Enseignement',
    'Vie Scolaire & Élèves',
    'Pédagogie & Évaluations',
    'Pilotage & Diffusion',
    'Sécurité & Système',
];

/**
 * Composant de la page Administration de SYGES.
 * Affiche l'ensemble des modules organisés par ordre de priorité opérationnelle
 * et regroupés par pôles d'activité cohérents.
 *
 * @returns {JSX.Element} La vue de l'administration.
 */
export default function Administration() {
    const { t } = useTranslation();
    const { can, isSuperAdmin } = usePermission();

    // Filtre strict : un module réservé Super Admin est totalement masqué aux autres rôles ; sinon vérification de la permission
    const visibleModules = adminModules.filter((module) => {
        if (module.superAdminOnly) return isSuperAdmin;
        if (isSuperAdmin) return true;
        if (!module.permission) return false;
        return can(module.permission);
    });

    // Regroupement des modules visibles par pôle d'activité selon l'ordre de priorité
    const groupedModules = CATEGORY_ORDER.map((category) => ({
        category,
        modules: visibleModules.filter((m) => m.category === category),
    })).filter((group) => group.modules.length > 0);

    return (
        <>
            <Head title={t('admin.title')} />
            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:p-8">
                {/* Titre et sous-titre de la page */}
                <div>
                    <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                        {t('admin.title')}
                    </h1>
                    <p className="text-muted-foreground mt-1.5 text-sm">
                        {t('admin.subtitle')}
                    </p>
                </div>

                {visibleModules.length === 0 ? (
                    <div className="border-border bg-card/40 flex flex-col items-center justify-center rounded-2xl border border-dashed p-12 text-center">
                        <ShieldCheck className="text-muted-foreground/40 mb-3 size-12" />
                        <h3 className="text-foreground text-base font-semibold">
                            {t('admin.no_modules')}
                        </h3>
                        <p className="text-muted-foreground mt-1 max-w-sm text-xs">
                            {t('admin.no_modules_desc')}
                        </p>
                    </div>
                ) : (
                    /* Affichage structuré par pôles de priorité opérationnelle */
                    <div className="flex flex-col gap-8">
                        {groupedModules.map((group) => (
                            <section
                                key={group.category}
                                className="flex flex-col gap-3.5"
                            >
                                {/* En-tête de pôle opérationnel */}
                                <div className="flex items-center gap-2 px-0.5">
                                    <span className="bg-primary/70 ring-primary/10 h-2 w-2 rounded-full ring-4" />
                                    <h2 className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
                                        {group.category}
                                    </h2>
                                    <div className="bg-border/60 ml-2 h-px flex-1" />
                                </div>

                                {/* Grille de cartes pour ce pôle */}
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    {group.modules.map((module) => {
                                        const IconComponent = module.icon;
                                        const isClickable =
                                            module.href && module.href !== '#';
                                        const CardWrapper = isClickable
                                            ? Link
                                            : 'div';
                                        const title = t(module.titleKey);
                                        const description = t(module.descKey);

                                        return (
                                            <CardWrapper
                                                key={module.titleKey}
                                                href={
                                                    isClickable
                                                        ? module.href
                                                        : undefined
                                                }
                                                className={`group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-slate-50/75 p-5 transition-all duration-200 ${
                                                    isClickable
                                                        ? 'cursor-pointer hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md'
                                                        : 'cursor-default opacity-85'
                                                }`}
                                            >
                                                {/* Côté gauche : Icône badge + Titre et Description */}
                                                <div className="flex min-w-0 items-center gap-4">
                                                    <div
                                                        className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${module.bgColor} ${module.color} shadow-xs transition-transform duration-200 group-hover:scale-105`}
                                                    >
                                                        <IconComponent className="size-6" />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <h3
                                                            className={`truncate text-sm font-bold sm:text-base ${
                                                                isClickable
                                                                    ? 'text-foreground group-hover:text-primary transition-colors'
                                                                    : 'text-foreground'
                                                            }`}
                                                        >
                                                            {title}
                                                        </h3>
                                                        <p className="text-muted-foreground mt-0.5 truncate text-xs">
                                                            {description}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Côté droit : Flèche de navigation */}
                                                {isClickable && (
                                                    <ChevronRight className="text-muted-foreground/40 group-hover:text-primary ml-3 size-4 shrink-0 transition-all group-hover:translate-x-1" />
                                                )}
                                            </CardWrapper>
                                        );
                                    })}
                                </div>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

/**
 * Configuration du layout et des fils d'Ariane pour la page Administration.
 */
Administration.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
    ],
};
