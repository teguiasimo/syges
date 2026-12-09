import { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    MessageSquare,
    Send,
    Radio,
    Coins,
    Settings,
    CheckCircle2,
    XCircle,
    Search,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatDate } from '@/lib/utils';
import {
    HistoriqueSms,
    SmsCampagne,
    SmsConfiguration,
    TypeCible,
    TypeNotification,
} from '@/types/communication';
import NouvelleCampagneModal from './modals/nouvelle-campagne-modal';
import SmsDirectModal from './modals/sms-direct-modal';
import ConfigPasserelleModal from './modals/config-passerelle-modal';
import RechargerSoldeModal from './modals/recharger-solde-modal';

interface CommunicationIndexProps {
    config: SmsConfiguration;
    campagnes: SmsCampagne[];
    historiqueSms: HistoriqueSms[];
    classes: { id: number; nom: string }[];
    niveaux: { id: number; nom: string }[];
    sections: { id: number; nom: string }[];
    etablissements: { id: number; nom: string }[];
    currentEtablissement: { id: number; nom: string } | null;
    filters: Record<string, any>;
}

/**
 * Vue principale du Module 14 : Communication & Notifications SMS (Gesco V1.1).
 *
 * Implémente :
 * - Gestion du solde et configuration de la passerelle SMS (Gesco 14.1).
 * - Envoi de notifications automatiques et campagnes groupées ciblées (14.2).
 * - Traçabilité exhaustive avec TanStack Table (14.3).
 * - Sanitisation stricte GSM 7-bit pour optimiser la facturation (14.4).
 *
 * @param {CommunicationIndexProps} props
 * @returns {JSX.Element}
 */
export default function CommunicationIndex({
    config,
    campagnes,
    historiqueSms,
    classes,
    niveaux,
    sections,
    currentEtablissement,
    filters,
}: CommunicationIndexProps) {
    const [activeTab, setActiveTab] = useState<
        'campagnes' | 'historique' | 'passerelle'
    >((filters.tab as any) || 'campagnes');

    // Modales
    const [isCampagneModalOpen, setIsCampagneModalOpen] = useState(false);
    const [isSmsDirectModalOpen, setIsSmsDirectModalOpen] = useState(false);
    const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
    const [isRechargerModalOpen, setIsRechargerModalOpen] = useState(false);

    // Filtres
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTypeNotif, setSelectedTypeNotif] = useState(
        filters.type_notification || 'all',
    );

    // 1. Colonnes TanStack Table pour les Campagnes de Masse
    const campagnesColumns = useMemo<ColumnDef<SmsCampagne>[]>(
        () => [
            {
                accessorKey: 'created_at',
                header: 'Date & Heure',
                cell: ({ row }) => {
                    const date = row.original.created_at
                        ? new Date(row.original.created_at)
                        : new Date();
                    return (
                        <div>
                            {/* Formatage obligatoire jj-mm-aaaa via formatDate */}
                            <span className="text-xs font-semibold text-slate-800">
                                {row.original.created_at
                                    ? formatDate(row.original.created_at)
                                    : '-'}
                            </span>
                            <div className="font-mono text-[10px] text-slate-500">
                                {date.toLocaleTimeString('fr-FR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'titre',
                header: 'Objet de la Campagne',
                cell: ({ row }) => (
                    <div className="min-w-0">
                        <span className="block truncate text-xs font-bold text-slate-900">
                            {row.original.titre}
                        </span>
                        <p
                            className="line-clamp-1 max-w-xs text-[10px] text-slate-500"
                            title={row.original.message_sanitise}
                        >
                            {row.original.message_sanitise}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'cible_type',
                header: 'Cible',
                cell: ({ row }) => {
                    const map: Record<
                        TypeCible,
                        { label: string; className: string }
                    > = {
                        tous: {
                            label: "Tout l'établissement",
                            className:
                                'bg-teal-50 text-teal-700 border-teal-200',
                        },
                        section: {
                            label: 'Section',
                            className: 'bg-sky-50 text-sky-700 border-sky-200',
                        },
                        niveau: {
                            label: 'Niveau',
                            className:
                                'bg-slate-100 text-slate-700 border-slate-200',
                        },
                        classe: {
                            label: 'Classe',
                            className:
                                'bg-emerald-50 text-emerald-700 border-emerald-200',
                        },
                        insolvables: {
                            label: 'Parents Insolvables',
                            className:
                                'bg-rose-50 text-rose-700 border-rose-200',
                        },
                    };
                    const conf = map[row.original.cible_type] || {
                        label: row.original.cible_type,
                        className: '',
                    };
                    return (
                        <Badge
                            variant="outline"
                            className={`text-[10px] whitespace-nowrap ${conf.className}`}
                        >
                            {conf.label}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'nombre_destinataires',
                header: () => <div className="text-center">Destinataires</div>,
                cell: ({ row }) => (
                    <div className="text-center text-xs font-bold text-slate-800">
                        {row.original.nombre_destinataires} parents
                    </div>
                ),
            },
            {
                accessorKey: 'total_credits',
                header: () => (
                    <div className="text-center">Crédits Déduits</div>
                ),
                cell: ({ row }) => (
                    <div className="text-center font-mono text-xs font-bold text-teal-600">
                        {row.original.total_credits} SMS
                    </div>
                ),
            },
            {
                accessorKey: 'statut',
                header: 'Statut',
                cell: () => (
                    <Badge className="flex w-fit items-center gap-1 bg-emerald-600 text-[10px] text-white">
                        <CheckCircle2 className="h-3 w-3" /> Diffusé
                    </Badge>
                ),
            },
            {
                id: 'lanceur',
                header: 'Diffusé Par',
                cell: ({ row }) => (
                    <span className="text-xs font-medium text-slate-500">
                        {row.original.lanceur?.name ?? 'Direction'}
                    </span>
                ),
            },
        ],
        [],
    );

    // 2. Colonnes TanStack Table pour l'Historique Détaillé
    const historiqueColumns = useMemo<ColumnDef<HistoriqueSms>[]>(
        () => [
            {
                accessorKey: 'created_at',
                header: 'Date & Heure',
                cell: ({ row }) => {
                    const date = row.original.created_at
                        ? new Date(row.original.created_at)
                        : new Date();
                    return (
                        <div className="font-mono text-xs">
                            {/* Formatage obligatoire jj-mm-aaaa via formatDate */}
                            <span className="font-semibold">
                                {row.original.created_at
                                    ? formatDate(row.original.created_at)
                                    : '-'}
                            </span>
                            <span className="ml-1 text-slate-400">
                                {date.toLocaleTimeString('fr-FR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </span>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'destinataire_telephone',
                header: 'Destinataire',
                cell: ({ row }) => (
                    <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900">
                            {row.original.destinataire_nom ?? "Parent d'élève"}
                        </div>
                        <span className="font-mono text-[10px] font-semibold text-teal-600">
                            {row.original.destinataire_telephone}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'type_notification',
                header: 'Nature',
                cell: ({ row }) => {
                    const map: Record<
                        TypeNotification,
                        { label: string; className: string }
                    > = {
                        alerte_absence: {
                            label: 'Alerte Absence',
                            className:
                                'bg-amber-100 text-amber-800 border-amber-200',
                        },
                        alerte_sanction: {
                            label: 'Alerte Sanction',
                            className:
                                'bg-rose-100 text-rose-800 border-rose-200',
                        },
                        rappel_paiement: {
                            label: 'Rappel Échéance',
                            className:
                                'bg-blue-100 text-blue-800 border-blue-200',
                        },
                        confirmation_recu: {
                            label: 'Reçu de Caisse',
                            className:
                                'bg-emerald-100 text-emerald-800 border-emerald-200',
                        },
                        campagne_masse: {
                            label: 'Campagne Masse',
                            className:
                                'bg-slate-100 text-slate-800 border-slate-200',
                        },
                        personnalise: {
                            label: 'Direct Unitaire',
                            className:
                                'bg-purple-100 text-purple-800 border-purple-200',
                        },
                    };
                    const c = map[row.original.type_notification] || {
                        label: row.original.type_notification,
                        className: '',
                    };
                    return (
                        <Badge
                            variant="outline"
                            className={`text-[10px] ${c.className}`}
                        >
                            {c.label}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'message',
                header: 'Message (GSM 7-bit)',
                cell: ({ row }) => (
                    <p
                        className="max-w-85 truncate text-xs text-slate-700"
                        title={row.original.message}
                    >
                        {row.original.message}
                    </p>
                ),
            },
            {
                accessorKey: 'credits_consommes',
                header: () => <div className="text-center">Crédits</div>,
                cell: ({ row }) => (
                    <div className="text-center font-mono text-xs font-bold text-slate-700">
                        {row.original.credits_consommes}
                    </div>
                ),
            },
            {
                accessorKey: 'statut_distribution',
                header: 'Distribution',
                cell: ({ row }) => {
                    const st = row.original.statut_distribution;
                    return st === 'envoye' ? (
                        <Badge className="flex w-fit items-center gap-1 bg-emerald-600 text-[10px] text-white">
                            <CheckCircle2 className="h-3 w-3" /> Délivré
                        </Badge>
                    ) : (
                        <Badge
                            variant="destructive"
                            className="flex w-fit items-center gap-1 text-[10px]"
                        >
                            <XCircle className="h-3 w-3" /> Échec
                        </Badge>
                    );
                },
            },
        ],
        [],
    );

    // Filtrage des éléments
    const filteredCampagnes = useMemo(() => {
        if (!searchQuery.trim()) return campagnes;
        const q = searchQuery.toLowerCase();
        return campagnes.filter(
            (c) =>
                c.titre.toLowerCase().includes(q) ||
                c.message_sanitise.toLowerCase().includes(q),
        );
    }, [campagnes, searchQuery]);

    const filteredHistorique = useMemo(() => {
        return historiqueSms.filter((h) => {
            if (
                selectedTypeNotif !== 'all' &&
                h.type_notification !== selectedTypeNotif
            ) {
                return false;
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const nom = (h.destinataire_nom || '').toLowerCase();
                const tel = h.destinataire_telephone.toLowerCase();
                const msg = h.message.toLowerCase();
                return nom.includes(q) || tel.includes(q) || msg.includes(q);
            }
            return true;
        });
    }, [historiqueSms, selectedTypeNotif, searchQuery]);

    const isSoldeBas = config.solde_credits <= config.seuil_alerte_solde;

    return (
        <>
            <Head title="Communication & Notifications SMS - SYGES" />

            {/* Conteneur principal plein écran avec espacement adaptatif et débordement maîtrisé */}
            <div className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête responsive avec boutons d'actions repliables */}
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="shrink-0 rounded-lg bg-teal-600 p-2 text-white">
                                <MessageSquare className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                                    Communication & Notifications SMS
                                </h1>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Établissement :{' '}
                                    <strong>{currentEtablissement?.nom}</strong>{' '}
                                    | Expéditeur officiel :{' '}
                                    <strong className="font-mono text-teal-600">
                                        {config.sender_id}
                                    </strong>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            onClick={() => setIsSmsDirectModalOpen(true)}
                            variant="outline"
                            className="flex h-9 items-center gap-1.5 text-xs"
                        >
                            <MessageSquare className="h-4 w-4" />
                            <span>SMS Direct</span>
                        </Button>
                        <Button
                            onClick={() => setIsCampagneModalOpen(true)}
                            className="flex h-9 items-center gap-1.5 bg-teal-600 text-xs text-white shadow-sm hover:bg-teal-700"
                        >
                            <Send className="h-4 w-4" />
                            <span>Diffuser une Campagne</span>
                        </Button>
                    </div>
                </div>

                {/* Cartes KPI et Solde adaptatives */}
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
                    <Card
                        className={`border-slate-200 ${isSoldeBas ? 'border-rose-200 bg-rose-50/50' : 'bg-emerald-50/40'}`}
                    >
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-600">
                                    Solde Crédits SMS
                                </span>
                                <Coins
                                    className={`h-4 w-4 ${isSoldeBas ? 'text-rose-600' : 'text-emerald-600'}`}
                                />
                            </div>
                            <div
                                className={`mt-1 text-xl font-extrabold tabular-nums ${isSoldeBas ? 'text-rose-700' : 'text-emerald-700'}`}
                            >
                                {config.solde_credits} SMS
                            </div>
                            <div className="mt-1 flex items-center justify-between">
                                <span className="text-[10px] text-slate-500">
                                    Alerte seuil : {config.seuil_alerte_solde}
                                </span>
                                <button
                                    onClick={() =>
                                        setIsRechargerModalOpen(true)
                                    }
                                    className="text-[10px] font-bold text-teal-600 hover:underline"
                                >
                                    Recharger +
                                </button>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">
                                    Campagnes Diffusées
                                </span>
                                <Send className="h-4 w-4 text-teal-600" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                                {campagnes.length}
                            </div>
                            <span className="text-[10px] text-slate-400">
                                Diffusion groupée aux parents
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">
                                    Total SMS Émis
                                </span>
                                <Radio className="h-4 w-4 text-slate-500" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                                {historiqueSms.length}
                            </div>
                            <span className="text-[10px] text-slate-400">
                                Audit trail & traçabilité
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200">
                        <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">
                                    Norme GSM 7-bit
                                </span>
                                <Radio className="h-4 w-4 text-amber-500" />
                            </div>
                            <div className="mt-1 text-base font-bold text-slate-800">
                                160 car. / SMS
                            </div>
                            <span className="text-[10px] text-slate-400">
                                Accents sanitisiés sans surcoût
                            </span>
                        </CardContent>
                    </Card>
                </div>

                {/* Onglets et Filtres avec défilement fluide */}
                <div className="space-y-4">
                    <div className="border-b border-slate-200 pb-2">
                        {/* Onglets avec défilement horizontal sur mobile */}
                        <div className="-mb-1 flex w-full shrink-0 items-center gap-2 overflow-x-auto pb-1">
                            <button
                                onClick={() => setActiveTab('campagnes')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeTab === 'campagnes'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <Send className="h-3.5 w-3.5 shrink-0" />
                                <span>Campagnes SMS ({campagnes.length})</span>
                            </button>
                            <button
                                onClick={() => setActiveTab('historique')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeTab === 'historique'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <Radio className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                    Journal des SMS ({historiqueSms.length})
                                </span>
                            </button>
                            <button
                                onClick={() => setActiveTab('passerelle')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeTab === 'passerelle'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <Settings className="h-3.5 w-3.5 shrink-0" />
                                <span>Passerelle Télécom & Sender ID</span>
                            </button>
                        </div>
                    </div>

                    {/* Barre d'outils de filtres responsive */}
                    {activeTab !== 'passerelle' && (
                        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
                                <Input
                                    placeholder="Rechercher par titre, destinataire ou contenu..."
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    className="h-9 w-full pl-9 text-xs"
                                />
                            </div>

                            {activeTab === 'historique' && (
                                <div className="w-full shrink-0 sm:w-52">
                                    <Select
                                        value={selectedTypeNotif}
                                        onValueChange={setSelectedTypeNotif}
                                    >
                                        <SelectTrigger className="h-9 w-full text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                Tous types
                                            </SelectItem>
                                            <SelectItem value="alerte_absence">
                                                Alertes Absence
                                            </SelectItem>
                                            <SelectItem value="alerte_sanction">
                                                Alertes Sanction
                                            </SelectItem>
                                            <SelectItem value="rappel_paiement">
                                                Rappels Échéance
                                            </SelectItem>
                                            <SelectItem value="confirmation_recu">
                                                Reçus de Caisse
                                            </SelectItem>
                                            <SelectItem value="campagne_masse">
                                                Campagnes de Masse
                                            </SelectItem>
                                            <SelectItem value="personnalise">
                                                SMS Directs
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Rendu des Tables TanStack avec carte enveloppante scrollable */}
                    {activeTab === 'campagnes' && (
                        <div className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
                            <DataTable
                                columns={campagnesColumns}
                                data={filteredCampagnes}
                            />
                        </div>
                    )}

                    {activeTab === 'historique' && (
                        <div className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
                            <DataTable
                                columns={historiqueColumns}
                                data={filteredHistorique}
                            />
                        </div>
                    )}

                    {activeTab === 'passerelle' && (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <Card className="border-slate-200">
                                <CardContent className="space-y-4 p-4">
                                    <div className="flex items-center justify-between border-b pb-3">
                                        <div className="flex items-center gap-2">
                                            <Settings className="h-5 w-5 shrink-0 text-teal-600" />
                                            <div>
                                                <h2 className="text-sm font-bold text-slate-800">
                                                    Passerelle Télécom Active
                                                </h2>
                                                <span className="text-[10px] text-slate-500">
                                                    Opérateur :{' '}
                                                    <strong>
                                                        {config.fournisseur.toUpperCase()}
                                                    </strong>
                                                </span>
                                            </div>
                                        </div>
                                        <Badge
                                            className={
                                                config.is_active
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-rose-600 text-white'
                                            }
                                        >
                                            {config.is_active
                                                ? 'Opérationnelle'
                                                : 'Désactivée'}
                                        </Badge>
                                    </div>

                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between border-b border-slate-100 py-1">
                                            <span className="text-slate-500">
                                                Sender ID (Expéditeur GSM) :
                                            </span>
                                            <span className="font-mono font-bold text-teal-600">
                                                {config.sender_id}
                                            </span>
                                        </div>
                                        <div className="flex justify-between border-b border-slate-100 py-1">
                                            <span className="text-slate-500">
                                                Solde de Crédits Actuel :
                                            </span>
                                            <span className="font-mono font-bold text-emerald-600">
                                                {config.solde_credits} SMS
                                            </span>
                                        </div>
                                        <div className="flex justify-between border-b border-slate-100 py-1">
                                            <span className="text-slate-500">
                                                Alerte Seuil Bas :
                                            </span>
                                            <span className="font-mono text-slate-800">
                                                {config.seuil_alerte_solde} SMS
                                            </span>
                                        </div>
                                        <div className="flex justify-between py-1">
                                            <span className="text-slate-500">
                                                URL Endpoint :
                                            </span>
                                            <span className="max-w-45 truncate font-mono text-slate-600 sm:max-w-xs">
                                                {config.api_url ||
                                                    'Par défaut SDK'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-stretch gap-2 pt-2 sm:flex-row sm:items-center">
                                        <Button
                                            onClick={() =>
                                                setIsConfigModalOpen(true)
                                            }
                                            variant="outline"
                                            className="h-9 flex-1 text-xs"
                                        >
                                            Modifier les Identifiants
                                        </Button>
                                        <Button
                                            onClick={() =>
                                                setIsRechargerModalOpen(true)
                                            }
                                            className="h-9 flex-1 bg-amber-500 text-xs text-white hover:bg-amber-600"
                                        >
                                            Recharger des Crédits
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-slate-200">
                                <CardContent className="space-y-3 p-4">
                                    <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                                        <Radio className="h-4 w-4 shrink-0 text-amber-500" />
                                        <span>
                                            Norme GSM 7-bit & Tarification
                                        </span>
                                    </h2>
                                    <p className="text-xs leading-relaxed text-slate-600">
                                        SYGES intègre un filtre de sanitisation
                                        automatique. Tous les caractères
                                        accentués français (ex:{' '}
                                        <code>é, è, ê, à, ç</code>) sont
                                        automatiquement convertis vers leurs
                                        équivalents ASCII (
                                        <code>e, e, e, a, c</code>).
                                    </p>
                                    <div className="space-y-1 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
                                        <div className="flex justify-between font-semibold">
                                            <span>
                                                Format GSM 7-bit standard :
                                            </span>
                                            <span className="text-emerald-600">
                                                160 caractères = 1 crédit
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-slate-400">
                                            <span>
                                                Format Unicode (évité par SYGES)
                                                :
                                            </span>
                                            <span className="text-rose-500">
                                                70 caractères = 1 crédit
                                            </span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </div>
            </div>

            {/* Modales */}
            <NouvelleCampagneModal
                open={isCampagneModalOpen}
                onOpenChange={setIsCampagneModalOpen}
                etablissementId={currentEtablissement?.id ?? 0}
                classes={classes}
                niveaux={niveaux}
                sections={sections}
                soldeCredits={config.solde_credits}
            />

            <SmsDirectModal
                open={isSmsDirectModalOpen}
                onOpenChange={setIsSmsDirectModalOpen}
                etablissementId={currentEtablissement?.id ?? 0}
            />

            <ConfigPasserelleModal
                open={isConfigModalOpen}
                onOpenChange={setIsConfigModalOpen}
                config={config}
            />

            <RechargerSoldeModal
                open={isRechargerModalOpen}
                onOpenChange={setIsRechargerModalOpen}
                etablissementId={currentEtablissement?.id ?? 0}
                soldeActuel={config.solde_credits}
            />
        </>
    );
}

/**
 * Fil d'Ariane pour la page Communication.
 */
CommunicationIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Communication & SMS',
            href: '/administration/communication',
        },
    ],
};
