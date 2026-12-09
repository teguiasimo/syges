import { Head, Link, usePage } from '@inertiajs/react';
import { BookOpen, GraduationCap, ShieldCheck } from 'lucide-react';
import { dashboard, login, register } from '@/routes';

/**
 * Page d'accueil officielle de la plateforme SYGES.
 * Présente l'écosystème de gestion d'établissement scolaire avec l'identité visuelle officielle.
 *
 * @returns {JSX.Element} Page d'accueil SYGES
 */
export default function Welcome() {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Bienvenue - SYGES Plateforme Scolaire" />
            <div className="flex min-h-screen flex-col items-center bg-[#FDFDFC] p-6 text-[#1b1b18] lg:justify-center lg:p-8">
                <header className="mb-6 w-full max-w-[335px] text-sm not-has-[nav]:hidden lg:max-w-4xl">
                    <nav className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <img
                                src="/images/syges-icon.png"
                                alt="SYGES"
                                className="size-8 rounded-lg object-contain"
                            />
                            <span className="text-foreground text-base font-bold tracking-tight">
                                SYGES
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            {auth.user ? (
                                <Link
                                    href={dashboard()}
                                    className="inline-block rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                                >
                                    Accéder au Tableau de Bord
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={login()}
                                        className="border-input text-foreground hover:bg-accent inline-block rounded-lg border px-4 py-2 text-xs font-medium"
                                    >
                                        Connexion
                                    </Link>
                                    <Link
                                        href={register()}
                                        className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                                    >
                                        Créer un compte
                                    </Link>
                                </>
                            )}
                        </div>
                    </nav>
                </header>
                <div className="flex w-full items-center justify-center opacity-100 transition-opacity duration-750 lg:grow">
                    <main className="border-border/60 flex w-full max-w-[335px] flex-col-reverse overflow-hidden rounded-2xl border shadow-xl lg:max-w-4xl lg:flex-row">
                        {/* Volet gauche : Présentation des modules clés */}
                        <div className="bg-card flex-1 p-6 pb-10 text-[13px] leading-5 lg:p-14">
                            <div className="mb-3 flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                                    Système Intégré SaaS
                                </span>
                            </div>
                            <h1 className="text-foreground mb-2 text-2xl font-bold tracking-tight">
                                SYGES • Gestion Scolaire
                            </h1>
                            <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
                                Plateforme unifiée de gestion d'établissement
                                scolaire : scolarité, attributions pédagogiques,
                                bulletins conformes APC, finances et discipline.
                            </p>
                            <div className="mb-8 space-y-4">
                                <div className="flex items-start gap-3">
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                        <GraduationCap className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-foreground text-xs font-semibold">
                                            Pédagogie & Bulletins APC
                                        </h3>
                                        <p className="text-muted-foreground text-xs">
                                            Gestion des évaluations, compétences
                                            ministérielles et génération des
                                            bulletins PDF.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                                        <BookOpen className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-foreground text-xs font-semibold">
                                            Attribution & Emplois du Temps
                                        </h3>
                                        <p className="text-muted-foreground text-xs">
                                            Affectation fluide des matières,
                                            enseignants et planification des
                                            séances de cours.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                        <ShieldCheck className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-foreground text-xs font-semibold">
                                            Sécurité & Multi-Tenancy
                                        </h3>
                                        <p className="text-muted-foreground text-xs">
                                            Contrôle d'accès granulaire RBAC et
                                            étanchéité stricte des données de
                                            l'établissement.
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <div className="border-border/50 border-t pt-4">
                                <Link
                                    href={login()}
                                    className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
                                >
                                    Accéder au portail
                                </Link>
                            </div>
                        </div>

                        {/* Volet droit : Logo officiel SYGES */}
                        <div className="relative flex aspect-[335/240] w-full shrink-0 flex-col items-center justify-center overflow-hidden bg-linear-to-br from-slate-950 via-slate-900 to-indigo-950 p-8 text-center lg:aspect-auto lg:w-105">
                            <div className="relative z-10 flex flex-col items-center gap-4">
                                <div className="rounded-3xl border border-white/20 bg-white/10 p-4 shadow-2xl backdrop-blur-md">
                                    <img
                                        src="/images/syges-icon.png"
                                        alt="Logo Officiel SYGES"
                                        className="size-28 object-contain sm:size-36"
                                    />
                                </div>
                                <div className="mt-2 space-y-1">
                                    <h2 className="text-2xl font-bold tracking-tight text-white">
                                        SYGES
                                    </h2>
                                    <p className="max-w-xs text-xs font-medium text-indigo-200/80">
                                        Système de Gestion d'Établissement
                                        Scolaire
                                    </p>
                                </div>
                            </div>
                            <div className="pointer-events-none absolute inset-0 bg-radial from-indigo-500/15 via-transparent to-transparent" />
                        </div>
                    </main>
                </div>
            </div>
        </>
    );
}
