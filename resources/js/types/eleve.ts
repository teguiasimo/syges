/**
 * Types TypeScript pour le Module 5 : Gestion des Élèves & Inscriptions (SYGES).
 * Conforme au Cahier des Charges Gesco V1.1 et SAGEES Schooling.
 */

export interface EtablissementRef {
    id: number;
    code: string;
    sigle?: string | null;
    nom: string;
    nom_en?: string | null;
    logo?: string | null;
    logo_url?: string | null;
    effective_logo?: string | null;
    telephone_1?: string | null;
    telephone_2?: string | null;
    adresse?: string | null;
    ville?: string | null;
    boite_postale?: string | null;
    devise?: string | null;
    ministere_tutelle?: string | null;
    ministere_tutelle_en?: string | null;
    delegation_regionale?: string | null;
    delegation_regionale_en?: string | null;
    delegation_departementale?: string | null;
    delegation_departementale_en?: string | null;
    nom_chef_etablissement?: string | null;
    titre_chef?: string | null;
    titre_chef_en?: string | null;
    titre_responsable_classe?: string | null;
    titre_responsable_classe_en?: string | null;
    logo_filigrane?: string | null;
    effective_filigrane?: string | null;
    filigrane_url?: string | null;
    // Configuration cachet officiel, signature & personnalisation des cartes scolaires
    cachet_path?: string | null;
    signature_chef_path?: string | null;
    afficher_cachet_cartes?: boolean;
    afficher_signature_cartes?: boolean;
    afficher_cachet_etats?: boolean;
    afficher_signature_etats?: boolean;
    carte_cachet_opacite?: number;
    carte_couleur_bandeau?: string | null;
    carte_couleur_frise?: string | null;
    institution?: {
        id: number;
        nom: string;
        nom_en?: string | null;
        devise?: string | null;
        devise_en?: string | null;
        ville?: string | null;
        boite_postale?: string | null;
        telephone_1?: string | null;
        delegation_regionale?: string | null;
        delegation_regionale_en?: string | null;
        logo?: string | null;
        logo_filigrane?: string | null;
    } | null;
    sections?: SectionRef[];
}

export interface SectionRef {
    id: number;
    etablissement_id: number;
    code: string;
    nom: string;
    langue?: string | null;
    cycles?: CycleRef[];
}

export interface CycleRef {
    id: number;
    section_id: number;
    code: string;
    nom: string;
    niveaux?: NiveauRef[];
}

export interface NiveauRef {
    id: number;
    cycle_id: number;
    code: string;
    nom: string;
    classes?: ClasseRef[];
}

export interface ClasseRef {
    id: number;
    etablissement_id?: number;
    niveau_id: number;
    code: string;
    nom: string;
    serie?: string;
    capacite_max: number;
    is_active: boolean;
    niveau?: {
        id: number;
        nom: string;
        code: string;
        cycle?: {
            id: number;
            nom: string;
            section?: {
                id: number;
                nom: string;
                etablissement?: {
                    id: number;
                    nom: string;
                    code?: string;
                    sigle?: string | null;
                };
            };
        };
    };
}

export interface AnneeScolaireRef {
    id: number;
    code: string;
    nom: string;
    statut: string;
    is_current: boolean;
}

export interface Eleve {
    id: number;
    matricule: string;
    matricule_national?: string | null;
    nom: string;
    prenom?: string | null;
    nom_complet: string;
    sexe: 'M' | 'F' | null;
    date_naissance?: string | null;
    lieu_naissance?: string | null;
    nationalite: string;
    photo_url?: string | null;
    nom_pere?: string | null;
    nom_mere?: string | null;
    nom_tuteur?: string | null;
    telephone_parent?: string | null;
    email_parent?: string | null;
    adresse?: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface Inscription {
    id: number;
    eleve_id: number;
    classe_id: number;
    etablissement_id?: number | null;
    annee_scolaire_id: number;
    type_inscription: 'nouveau' | 'reinscription';
    is_redoublant: boolean;
    statut: 'en_attente' | 'validee' | 'suspendue' | 'exclu' | 'transfere';
    date_inscription: string;
    motif_sortie?: string | null;
    etablissement_provenance?: string | null;
    observations?: string | null;
    created_at: string;
    updated_at: string;

    // Relations imbriquées
    eleve: Eleve;
    classe: ClasseRef;
    etablissement?: EtablissementRef | null;
    annee_scolaire?: AnneeScolaireRef | null;
    /** Langue résolue automatiquement depuis la section ('fr' ou 'en') pour les cartes scolaires. */
    langue_carte?: 'fr' | 'en';
}

export interface EleveStats {
    totalInscrits: number;
    totalFilles: number;
    totalGarcons: number;
    totalNonDefinis?: number;
    totalRedoublants: number;
    totalEnAttente: number;
    nonInscritsCount: number;
}
