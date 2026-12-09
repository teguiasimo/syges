import React, { useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    CheckSquare,
    ChevronDown,
    ChevronRight,
    Layers,
    Plus,
    Search,
    SlidersHorizontal,
    Square,
    Tag,
    X,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type {
    CategorieFrais,
    NiveauFinanceRef,
    TypeFrais,
} from '@/types/finance';

/**
 * Propriétés du panneau pleine largeur d'affectation des Frais du Catalogue aux Niveaux pédagogiques.
 */
interface PanneauAffectationNiveauxProps {
    anneeId: number;
    etablissementId: number;
    typesFrais: TypeFrais[];
    categoriesFrais: CategorieFrais[];
    niveaux: NiveauFinanceRef[];
    preselectedTypeFrais?: TypeFrais | null;
    onOpenCreateTypeFrais: () => void;
    onClosePanel: () => void;
}

/**
 * Groupe de frais rattachés à une même catégorie pour un affichage aéré et repliable.
 */
interface GroupeFraisParCategorie {
    cle: string;
    nom: string;
    description: string | null;
    frais: TypeFrais[];
    montantCumule: number;
}

/**
 * Espace de travail pleine largeur en 2 colonnes côte à côte pour rattacher les Frais du Catalogue
 * aux Niveaux pédagogiques (`02. Grille par Niveau`).
 *
 * Conçu pour rester parfaitement lisible et aéré même lorsqu'un complexe scolaire gère
 * des dizaines de frais (Maternelle, Primaire, Secondaire, Examens, Services) et une vingtaine de niveaux :
 * - Colonne gauche : recherche instantanée, filtres et accordéons clairs par Catégorie de Frais.
 * - Colonne droite : recherche de niveau, cartes spacieuses par Section/Cycle avec coche en 1 clic
 *   et barre de contrôle affichant le montant cumulé par élève avant validation.
 *
 * @param {PanneauAffectationNiveauxProps} props Propriétés du composant
 * @returns {JSX.Element} Panneau pleine largeur d'affectation multi-niveaux
 */
export default function PanneauAffectationNiveaux({
    anneeId,
    etablissementId,
    typesFrais,
    categoriesFrais,
    niveaux,
    preselectedTypeFrais = null,
    onOpenCreateTypeFrais,
    onClosePanel,
}: PanneauAffectationNiveauxProps) {
    const [searchFrais, setSearchFrais] = useState<string>('');
    const [selectedCategorieFilter, setSelectedCategorieFilter] =
        useState<string>('all');
    const [collapsedCategories, setCollapsedCategories] = useState<
        Record<string, boolean>
    >({});

    const [searchNiveau, setSearchNiveau] = useState<string>('');
    const [selectedCycleFilter, setSelectedCycleFilter] =
        useState<string>('all');

    const [selectedTypeFraisIds, setSelectedTypeFraisIds] = useState<number[]>(
        [],
    );
    const [selectedNiveauIds, setSelectedNiveauIds] = useState<number[]>([]);
    const [showSerieInput, setShowSerieInput] = useState<boolean>(false);
    const [serie, setSerie] = useState<string>('');
    const [isObligatoire, setIsObligatoire] = useState<boolean>(true);
    const [submitting, setSubmitting] = useState<boolean>(false);

    /**
     * Initialise la pré-sélection lorsqu'un frais spécifique est ciblé depuis l'onglet Catalogue.
     */
    useEffect(() => {
        if (preselectedTypeFrais) {
            setSelectedTypeFraisIds([preselectedTypeFrais.id]);
            const dejaRattaches = (
                preselectedTypeFrais.frais_scolaires ?? []
            ).map((fs) => Number(fs.niveau_id));
            setSelectedNiveauIds(Array.from(new Set(dejaRattaches)));
        }
    }, [preselectedTypeFrais]);

    /**
     * Frais du catalogue filtrés par texte de recherche et catégorie.
     */
    const filteredTypesFrais = useMemo(() => {
        const terme = searchFrais.trim().toLowerCase();

        return typesFrais.filter((tf) => {
            if (
                selectedCategorieFilter !== 'all' &&
                String(tf.categorie_frais_id ?? 'none') !==
                    selectedCategorieFilter
            ) {
                return false;
            }

            if (terme !== '') {
                const libelle = tf.libelle.toLowerCase();
                const catNom = (tf.categorie_frais?.nom ?? '').toLowerCase();
                const desc = (tf.description ?? '').toLowerCase();
                return (
                    libelle.includes(terme) ||
                    catNom.includes(terme) ||
                    desc.includes(terme)
                );
            }

            return true;
        });
    }, [typesFrais, searchFrais, selectedCategorieFilter]);

    /**
     * Regroupe les frais filtrés par Catégorie de Frais pour une lecture structurée et aérée.
     */
    const groupesFraisParCategorie = useMemo<GroupeFraisParCategorie[]>(() => {
        const map = new Map<string, GroupeFraisParCategorie>();

        categoriesFrais.forEach((cat) => {
            map.set(String(cat.id), {
                cle: String(cat.id),
                nom: cat.nom,
                description: cat.description,
                frais: [],
                montantCumule: 0,
            });
        });

        filteredTypesFrais.forEach((tf) => {
            const cle = tf.categorie_frais_id
                ? String(tf.categorie_frais_id)
                : 'none';
            if (!map.has(cle)) {
                map.set(cle, {
                    cle,
                    nom:
                        tf.categorie_frais?.nom ??
                        'Autres Frais (Sans catégorie)',
                    description: tf.categorie_frais?.description ?? null,
                    frais: [],
                    montantCumule: 0,
                });
            }
            const grp = map.get(cle)!;
            grp.frais.push(tf);
            grp.montantCumule += Number(tf.montant_defaut || 0);
        });

        return Array.from(map.values()).filter((g) => g.frais.length > 0);
    }, [filteredTypesFrais, categoriesFrais]);

    /**
     * Regroupe l'ensemble des niveaux par Section & Cycle pédagogique.
     */
    const tousLesGroupesNiveaux = useMemo(() => {
        const map = new Map<
            string,
            { titre: string; niveaux: NiveauFinanceRef[] }
        >();

        niveaux.forEach((niv) => {
            const cycleNom = niv.cycle?.nom ?? 'Niveaux pédagogiques';
            const sectionNom = niv.cycle?.section?.nom;
            const cle = niv.cycle?.id ? `cycle_${niv.cycle.id}` : 'default';
            const titre = sectionNom ? `${sectionNom} • ${cycleNom}` : cycleNom;

            if (!map.has(cle)) {
                map.set(cle, { titre, niveaux: [] });
            }
            map.get(cle)!.niveaux.push(niv);
        });

        return Array.from(map.entries()).map(([cle, val]) => ({
            cle,
            titre: val.titre,
            niveaux: val.niveaux,
        }));
    }, [niveaux]);

    /**
     * Groupes de niveaux filtrés par cycle et par recherche rapide.
     */
    const groupesNiveauxAffiches = useMemo(() => {
        const terme = searchNiveau.trim().toLowerCase();

        return tousLesGroupesNiveaux
            .filter(
                (g) =>
                    selectedCycleFilter === 'all' ||
                    g.cle === selectedCycleFilter,
            )
            .map((g) => ({
                ...g,
                niveaux:
                    terme === ''
                        ? g.niveaux
                        : g.niveaux.filter(
                              (n) =>
                                  n.nom.toLowerCase().includes(terme) ||
                                  (n.code ?? '')
                                      .toLowerCase()
                                      .includes(terme) ||
                                  g.titre.toLowerCase().includes(terme),
                          ),
            }))
            .filter((g) => g.niveaux.length > 0);
    }, [tousLesGroupesNiveaux, selectedCycleFilter, searchNiveau]);

    /**
     * Comptabilise pour chaque niveau combien des frais actuellement cochés lui sont déjà rattachés.
     */
    const compteurDejaLieParNiveau = useMemo(() => {
        const map = new Map<number, number>();
        if (selectedTypeFraisIds.length === 0) return map;

        typesFrais
            .filter((tf) => selectedTypeFraisIds.includes(tf.id))
            .forEach((tf) => {
                const niveauxUniquesFrais = new Set<number>(
                    (tf.frais_scolaires ?? []).map((fs) =>
                        Number(fs.niveau_id),
                    ),
                );
                niveauxUniquesFrais.forEach((nivId) => {
                    map.set(nivId, (map.get(nivId) ?? 0) + 1);
                });
            });

        return map;
    }, [selectedTypeFraisIds, typesFrais]);

    /**
     * Montant unitaire cumulé (par élève) des frais actuellement cochés dans la colonne de gauche.
     */
    const montantUnitaireSelectionne = useMemo(() => {
        return typesFrais
            .filter((tf) => selectedTypeFraisIds.includes(tf.id))
            .reduce((acc, tf) => acc + Number(tf.montant_defaut || 0), 0);
    }, [typesFrais, selectedTypeFraisIds]);

    /**
     * Bascule l'ouverture / fermeture visuelle d'un bloc de catégorie.
     */
    const toggleCollapseCategorie = (cle: string) => {
        setCollapsedCategories((prev) => ({
            ...prev,
            [cle]: !prev[cle],
        }));
    };

    /**
     * Coche ou décoche un frais individuel du catalogue.
     */
    const toggleTypeFrais = (id: number) => {
        setSelectedTypeFraisIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    /**
     * Coche ou décoche simultanément tous les frais d'une liste donnée (ex: toute une catégorie).
     */
    const toggleGroupeFrais = (liste: TypeFrais[]) => {
        const ids = liste.map((f) => f.id);
        const tousCoches =
            ids.length > 0 &&
            ids.every((id) => selectedTypeFraisIds.includes(id));

        if (tousCoches) {
            setSelectedTypeFraisIds((prev) =>
                prev.filter((id) => !ids.includes(id)),
            );
        } else {
            setSelectedTypeFraisIds((prev) =>
                Array.from(new Set([...prev, ...ids])),
            );
        }
    };

    /**
     * Coche ou décoche un niveau pédagogique individuel.
     */
    const toggleNiveau = (id: number) => {
        setSelectedNiveauIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    /**
     * Coche ou décoche tous les niveaux d'un cycle ou d'une sélection affichée.
     */
    const toggleListeNiveaux = (liste: NiveauFinanceRef[]) => {
        const ids = liste.map((n) => n.id);
        const tousCoches =
            ids.length > 0 && ids.every((id) => selectedNiveauIds.includes(id));

        if (tousCoches) {
            setSelectedNiveauIds((prev) =>
                prev.filter((id) => !ids.includes(id)),
            );
        } else {
            setSelectedNiveauIds((prev) =>
                Array.from(new Set([...prev, ...ids])),
            );
        }
    };

    /**
     * Soumet l'affectation groupée multi-frais × multi-niveaux au serveur.
     */
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (
            selectedTypeFraisIds.length === 0 ||
            selectedNiveauIds.length === 0
        ) {
            toast.error(
                'Veuillez cocher au moins un frais à gauche et au moins un niveau à droite.',
                {
                    position: 'top-right',
                },
            );
            return;
        }

        setSubmitting(true);
        router.post(
            '/administration/finances/tarifs/affecter-niveaux',
            {
                annee_scolaire_id: anneeId,
                etablissement_id: etablissementId,
                type_frais_ids: selectedTypeFraisIds,
                niveau_ids: selectedNiveauIds,
                serie:
                    showSerieInput && serie.trim() !== '' ? serie.trim() : null,
                obligatoire: isObligatoire,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `${selectedTypeFraisIds.length} frais appliqué(s) avec succès sur ${selectedNiveauIds.length} niveau(x).`,
                        {
                            position: 'top-right',
                            className: 'bg-emerald-600 text-white border-none',
                        },
                    );
                    onClosePanel();
                },
                onError: (err) => {
                    const first = Object.values(err)[0] as string;
                    toast.error(
                        first || 'Erreur lors du rattachement aux niveaux.',
                        {
                            position: 'top-right',
                        },
                    );
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const totalCombinaisons =
        selectedTypeFraisIds.length * selectedNiveauIds.length;
    const niveauxVisibles = useMemo(
        () => groupesNiveauxAffiches.flatMap((g) => g.niveaux),
        [groupesNiveauxAffiches],
    );

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            {/* Barre supérieure d'orientation et de retour */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
                <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-600 text-xs font-black text-white">
                            ⇄
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 sm:text-base">
                            Espace d'Affectation Multi-Niveaux
                        </h4>
                    </div>
                    <p className="text-xs text-slate-500">
                        Sélectionnez à gauche les frais configurés au Catalogue,
                        puis cochez à droite les niveaux ou cycles entiers.
                    </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onOpenCreateTypeFrais}
                        className="h-9 border-emerald-300 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                        <Plus className="mr-1 h-3.5 w-3.5" /> Nouveau Frais au
                        Catalogue
                    </Button>
                </div>
            </div>

            {/* Disposition Pleine Largeur en 2 Grandes Colonnes Côte à Côte */}
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
                {/* ================================================================= */}
                {/* COLONNE GAUCHE (7/12) : CATALOGUE DES FRAIS GROUPÉS PAR CATÉGORIE */}
                {/* ================================================================= */}
                <Card className="border-slate-200 shadow-xs xl:col-span-7">
                    <CardContent className="space-y-4 p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-2">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                                    1
                                </span>
                                <div>
                                    <h5 className="text-sm font-bold text-slate-900">
                                        Choisir les Frais du Catalogue
                                    </h5>
                                    <p className="text-[11px] text-slate-500">
                                        {selectedTypeFraisIds.length} frais
                                        coché(s) sur {typesFrais.length}{' '}
                                        disponibles
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                {filteredTypesFrais.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            toggleGroupeFrais(
                                                filteredTypesFrais,
                                            )
                                        }
                                        className="cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
                                    >
                                        {filteredTypesFrais.every((f) =>
                                            selectedTypeFraisIds.includes(f.id),
                                        )
                                            ? 'Décocher les frais affichés'
                                            : `Tout cocher (${filteredTypesFrais.length})`}
                                    </button>
                                )}
                                {selectedTypeFraisIds.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedTypeFraisIds([])
                                        }
                                        className="cursor-pointer text-xs text-slate-500 hover:text-red-600"
                                    >
                                        Réinitialiser
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Barre de recherche & filtres rapides des frais */}
                        <div className="space-y-3">
                            <div className="flex flex-col gap-2.5 sm:flex-row">
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <Input
                                        placeholder="Rechercher un frais (ex: Inscription, Tranche 1, CEPE, Bus...)"
                                        value={searchFrais}
                                        onChange={(e) =>
                                            setSearchFrais(e.target.value)
                                        }
                                        className="h-9 pr-8 pl-9 text-xs"
                                    />
                                    {searchFrais && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchFrais('')}
                                            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Filtre par Catégorie de Frais */}
                            {categoriesFrais.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategorieFilter('all')
                                        }
                                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                            selectedCategorieFilter === 'all'
                                                ? 'border-slate-900 bg-slate-900 text-white'
                                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        Toutes les catégories (
                                        {typesFrais.length})
                                    </button>
                                    {categoriesFrais.map((cat) => {
                                        const count = typesFrais.filter(
                                            (t) =>
                                                Number(t.categorie_frais_id) ===
                                                cat.id,
                                        ).length;
                                        if (count === 0) return null;
                                        const isActive =
                                            selectedCategorieFilter ===
                                            String(cat.id);
                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedCategorieFilter(
                                                        isActive
                                                            ? 'all'
                                                            : String(cat.id),
                                                    )
                                                }
                                                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                                    isActive
                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                                                }`}
                                            >
                                                {cat.nom} ({count})
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Liste aérée des frais groupés par Catégorie */}
                        {groupesFraisParCategorie.length === 0 ? (
                            <div className="space-y-2 rounded-xl border border-dashed border-slate-300 p-6 text-center">
                                <p className="text-xs text-slate-500">
                                    Aucun frais du catalogue ne correspond aux
                                    filtres sélectionnés.
                                </p>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={onOpenCreateTypeFrais}
                                    className="h-8 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                                >
                                    <Plus className="mr-1 h-3.5 w-3.5" /> Créer
                                    un nouveau frais
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {groupesFraisParCategorie.map((groupe) => {
                                    const isCollapsed = Boolean(
                                        collapsedCategories[groupe.cle],
                                    );
                                    const nbCochesDansGroupe =
                                        groupe.frais.filter((f) =>
                                            selectedTypeFraisIds.includes(f.id),
                                        ).length;
                                    const toutGroupeCoche =
                                        groupe.frais.length > 0 &&
                                        nbCochesDansGroupe ===
                                            groupe.frais.length;

                                    return (
                                        <div
                                            key={groupe.cle}
                                            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                                        >
                                            {/* En-tête de la Catégorie */}
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50 px-4 py-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleCollapseCategorie(
                                                            groupe.cle,
                                                        )
                                                    }
                                                    className="flex min-w-0 cursor-pointer items-center gap-2 text-left"
                                                >
                                                    {isCollapsed ? (
                                                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                                                    ) : (
                                                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                                                    )}
                                                    <Tag className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                    <span className="text-xs font-bold text-slate-900 sm:text-sm">
                                                        {groupe.nom}
                                                    </span>
                                                    <Badge
                                                        variant="outline"
                                                        className="px-1.5 py-0 text-[10px] font-semibold"
                                                    >
                                                        {nbCochesDansGroupe}/
                                                        {groupe.frais.length}
                                                    </Badge>
                                                </button>

                                                <div className="flex items-center gap-3">
                                                    <span className="hidden text-[11px] font-semibold text-slate-500 tabular-nums sm:inline">
                                                        Cumul catégorie :{' '}
                                                        <strong className="text-slate-800">
                                                            {groupe.montantCumule.toLocaleString(
                                                                'fr-FR',
                                                            )}{' '}
                                                            FCFA
                                                        </strong>
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            toggleGroupeFrais(
                                                                groupe.frais,
                                                            )
                                                        }
                                                        className="cursor-pointer text-[11px] font-bold text-emerald-700 hover:underline"
                                                    >
                                                        {toutGroupeCoche
                                                            ? 'Décocher la catégorie'
                                                            : 'Cocher la catégorie'}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Lignes spacieuses des frais de cette catégorie */}
                                            {!isCollapsed && (
                                                <div className="divide-y divide-slate-100">
                                                    {groupe.frais.map((tf) => {
                                                        const checked =
                                                            selectedTypeFraisIds.includes(
                                                                tf.id,
                                                            );
                                                        const nbNivDejaLies =
                                                            new Set(
                                                                (
                                                                    tf.frais_scolaires ??
                                                                    []
                                                                ).map((fs) =>
                                                                    Number(
                                                                        fs.niveau_id,
                                                                    ),
                                                                ),
                                                            ).size;

                                                        return (
                                                            <div
                                                                key={tf.id}
                                                                onClick={() =>
                                                                    toggleTypeFrais(
                                                                        tf.id,
                                                                    )
                                                                }
                                                                role="button"
                                                                tabIndex={0}
                                                                onKeyDown={(
                                                                    e,
                                                                ) => {
                                                                    if (
                                                                        e.key ===
                                                                            'Enter' ||
                                                                        e.key ===
                                                                            ' '
                                                                    ) {
                                                                        e.preventDefault();
                                                                        toggleTypeFrais(
                                                                            tf.id,
                                                                        );
                                                                    }
                                                                }}
                                                                className={`flex cursor-pointer flex-col justify-between gap-2.5 px-4 py-3 transition-colors sm:flex-row sm:items-center ${
                                                                    checked
                                                                        ? 'bg-emerald-50/70'
                                                                        : 'hover:bg-slate-50/80'
                                                                }`}
                                                            >
                                                                <div className="flex min-w-0 items-start gap-3">
                                                                    {checked ? (
                                                                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                                                    ) : (
                                                                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                                                    )}
                                                                    <div className="min-w-0 space-y-0.5">
                                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                                            <span className="text-xs font-bold text-slate-900 sm:text-sm">
                                                                                {
                                                                                    tf.libelle
                                                                                }
                                                                            </span>
                                                                            <Badge
                                                                                variant="outline"
                                                                                className="px-1.5 py-0 text-[10px] font-bold tabular-nums"
                                                                                title="Ordre de priorité de prélèvement"
                                                                            >
                                                                                Priorité
                                                                                #
                                                                                {tf.ordre_priorite ??
                                                                                    10}
                                                                            </Badge>
                                                                        </div>

                                                                        {(tf.description ||
                                                                            tf.date_limite_defaut) && (
                                                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                                                                                {tf.date_limite_defaut && (
                                                                                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                                                                                        <Calendar className="h-3 w-3 text-slate-400" />
                                                                                        Échéance
                                                                                        :{' '}
                                                                                        {formatDate(
                                                                                            tf.date_limite_defaut,
                                                                                        )}
                                                                                    </span>
                                                                                )}
                                                                                {tf.description && (
                                                                                    <span>
                                                                                        {
                                                                                            tf.description
                                                                                        }
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div className="flex shrink-0 items-center justify-between gap-1.5 pl-7 sm:flex-col sm:items-end sm:justify-center sm:pl-0">
                                                                    <span className="text-xs font-black text-emerald-700 tabular-nums sm:text-sm">
                                                                        {Number(
                                                                            tf.montant_defaut ||
                                                                                0,
                                                                        ).toLocaleString(
                                                                            'fr-FR',
                                                                        )}{' '}
                                                                        FCFA
                                                                    </span>
                                                                    <span
                                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                                            nbNivDejaLies >
                                                                            0
                                                                                ? 'bg-emerald-100/80 text-emerald-800'
                                                                                : 'bg-slate-100 text-slate-500'
                                                                        }`}
                                                                    >
                                                                        {nbNivDejaLies >
                                                                        0
                                                                            ? `Déjà sur ${nbNivDejaLies} niv.`
                                                                            : 'Non rattaché'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* ================================================================= */}
                {/* COLONNE DROITE (5/12) : ARBORESCENCE DES NIVEAUX & VALIDATION     */}
                {/* ================================================================= */}
                <Card className="border-slate-200 shadow-xs xl:sticky xl:top-4 xl:col-span-5">
                    <CardContent className="space-y-4 p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-2">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                                    2
                                </span>
                                <div>
                                    <h5 className="text-sm font-bold text-slate-900">
                                        Cocher les Niveaux Cibles
                                    </h5>
                                    <p className="text-[11px] text-slate-500">
                                        {selectedNiveauIds.length} niveau(x)
                                        coché(s) sur {niveaux.length}
                                    </p>
                                </div>
                            </div>

                            {niveauxVisibles.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        toggleListeNiveaux(niveauxVisibles)
                                    }
                                    className="cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
                                >
                                    {niveauxVisibles.every((n) =>
                                        selectedNiveauIds.includes(n.id),
                                    )
                                        ? 'Tout décocher'
                                        : 'Tout cocher'}
                                </button>
                            )}
                        </div>

                        {/* Recherche rapide de niveau + filtre par Cycle */}
                        <div className="space-y-2.5">
                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <Input
                                    placeholder="Filtrer un niveau ou cycle (ex: SIL, CM2, Primaire, 6ème...)"
                                    value={searchNiveau}
                                    onChange={(e) =>
                                        setSearchNiveau(e.target.value)
                                    }
                                    className="h-9 pr-8 pl-9 text-xs"
                                />
                                {searchNiveau && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchNiveau('')}
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>

                            {tousLesGroupesNiveaux.length > 1 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCycleFilter('all')
                                        }
                                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                            selectedCycleFilter === 'all'
                                                ? 'border-slate-900 bg-slate-900 text-white'
                                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        Tous les cycles ({niveaux.length})
                                    </button>
                                    {tousLesGroupesNiveaux.map((grp) => {
                                        const isActif =
                                            selectedCycleFilter === grp.cle;
                                        return (
                                            <button
                                                key={grp.cle}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedCycleFilter(
                                                        isActif
                                                            ? 'all'
                                                            : grp.cle,
                                                    )
                                                }
                                                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                                    isActif
                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                                                }`}
                                            >
                                                {grp.titre} (
                                                {grp.niveaux.length})
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Cartes spacieuses des Cycles & Tuiles de Niveaux */}
                        <div className="space-y-3.5">
                            {groupesNiveauxAffiches.map((groupe) => {
                                const nbCochesCycle = groupe.niveaux.filter(
                                    (n) => selectedNiveauIds.includes(n.id),
                                ).length;
                                const allCycleSelected =
                                    groupe.niveaux.length > 0 &&
                                    nbCochesCycle === groupe.niveaux.length;

                                return (
                                    <div
                                        key={groupe.cle}
                                        className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <Layers className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                <span className="text-xs font-bold text-slate-800">
                                                    {groupe.titre}
                                                </span>
                                                <Badge
                                                    variant="outline"
                                                    className="px-1.5 py-0 text-[10px] tabular-nums"
                                                >
                                                    {nbCochesCycle}/
                                                    {groupe.niveaux.length}
                                                </Badge>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleListeNiveaux(
                                                        groupe.niveaux,
                                                    )
                                                }
                                                className="cursor-pointer text-[11px] font-bold text-emerald-700 hover:underline"
                                            >
                                                {allCycleSelected
                                                    ? 'Décocher ce cycle'
                                                    : `Tout cocher (${groupe.niveaux.length})`}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                            {groupe.niveaux.map((niv) => {
                                                const checked =
                                                    selectedNiveauIds.includes(
                                                        niv.id,
                                                    );
                                                const nbDejaLies =
                                                    compteurDejaLieParNiveau.get(
                                                        niv.id,
                                                    ) ?? 0;

                                                return (
                                                    <button
                                                        key={niv.id}
                                                        type="button"
                                                        onClick={() =>
                                                            toggleNiveau(niv.id)
                                                        }
                                                        className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-left transition-all ${
                                                            checked
                                                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                                                : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400'
                                                        }`}
                                                    >
                                                        {checked ? (
                                                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0" />
                                                        ) : (
                                                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                                        )}
                                                        <div className="min-w-0 flex-1">
                                                            <div className="text-xs leading-tight font-bold">
                                                                {niv.nom}
                                                            </div>
                                                            {nbDejaLies > 0 && (
                                                                <div
                                                                    className={`mt-0.5 text-[10px] font-medium ${
                                                                        checked
                                                                            ? 'text-emerald-100'
                                                                            : 'text-emerald-600'
                                                                    }`}
                                                                >
                                                                    {selectedTypeFraisIds.length ===
                                                                    1
                                                                        ? 'Déjà appliqué'
                                                                        : `${nbDejaLies}/${selectedTypeFraisIds.length} déjà lié(s)`}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Option avancée repliable : Série spécifique (Second Cycle) */}
                        <div className="border-t border-slate-200 pt-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowSerieInput((prev) => !prev)
                                }
                                className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700"
                            >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                <span>
                                    {showSerieInput
                                        ? 'Masquer la restriction par série'
                                        : 'Option Second Cycle : restreindre à une série (ex: A4, C, D)'}
                                </span>
                            </button>

                            {showSerieInput && (
                                <div className="mt-2 space-y-1">
                                    <Label className="text-[11px] text-slate-500">
                                        Code série (laisser vide pour appliquer
                                        à toutes les séries du niveau)
                                    </Label>
                                    <Input
                                        placeholder="Ex: C, D, A4"
                                        value={serie}
                                        onChange={(e) =>
                                            setSerie(e.target.value)
                                        }
                                        className="h-8 text-xs"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Bloc Récapitulatif en Direct & Bouton d'Application */}
                        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-slate-600">
                                    Cumul des frais cochés :
                                </span>
                                <span className="text-sm font-black text-emerald-700 tabular-nums">
                                    {montantUnitaireSelectionne.toLocaleString(
                                        'fr-FR',
                                    )}{' '}
                                    FCFA / élève
                                </span>
                            </div>

                            {/* Caractère d'exigibilité pour ce rattachement */}
                            <div className="flex flex-col justify-between gap-2 border-t border-emerald-200/80 pt-2 text-xs sm:flex-row sm:items-center">
                                <span className="font-semibold text-slate-700">
                                    Caractère d'exigibilité :
                                </span>
                                <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setIsObligatoire(true)}
                                        className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                            isObligatoire
                                                ? 'bg-emerald-600 text-white shadow-2xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        Obligatoire (tous)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsObligatoire(false)}
                                        className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                            !isObligatoire
                                                ? 'bg-sky-600 text-white shadow-2xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        Optionnel (souscription)
                                    </button>
                                </div>
                            </div>

                            <div className="text-[11px] text-slate-600">
                                {totalCombinaisons > 0 ? (
                                    <span>
                                        Opération prête :{' '}
                                        <strong className="text-slate-900">
                                            {selectedTypeFraisIds.length} frais
                                            × {selectedNiveauIds.length}{' '}
                                            niveau(x) = {totalCombinaisons}{' '}
                                            rattachement(s)
                                        </strong>
                                    </span>
                                ) : (
                                    <span>
                                        Cochez au moins 1 frais à gauche et 1
                                        niveau à droite pour activer
                                        l'enregistrement.
                                    </span>
                                )}
                            </div>

                            <Button
                                type="submit"
                                disabled={submitting || totalCombinaisons === 0}
                                className="flex h-10 w-full items-center justify-center gap-2 bg-emerald-600 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                            >
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                {submitting
                                    ? 'Application et calcul des comptes en cours...'
                                    : totalCombinaisons > 0
                                      ? `Appliquer ces ${selectedTypeFraisIds.length} frais aux ${selectedNiveauIds.length} niveau(x)`
                                      : 'Sélectionnez les frais et les niveaux'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </form>
    );
}
