/**
 * Dictionnaire de traduction en langue française (FR) pour l'application SYGES.
 * Contient les libellés de l'ensemble des modules, de la navigation, des actions communes et de l'authentification.
 */
export const fr = {
    // Éléments transversaux et boutons d'action
    common: {
        save: 'Enregistrer',
        cancel: 'Annuler',
        delete: 'Supprimer',
        edit: 'Modifier',
        create: 'Créer',
        add: 'Ajouter',
        back: 'Retour',
        close: 'Fermer',
        search: 'Rechercher...',
        filter: 'Filtrer',
        reset: 'Réinitialiser',
        actions: 'Actions',
        status: 'Statut',
        active: 'Actif',
        inactive: 'Inactif',
        loading: 'Chargement en cours...',
        confirm: 'Confirmer',
        confirmation_title: 'Êtes-vous sûr ?',
        confirmation_desc: 'Cette action est irréversible.',
        yes: 'Oui',
        no: 'Non',
        details: 'Détails',
        export: 'Exporter',
        import: 'Importer',
        refresh: 'Actualiser',
        all: 'Tous',
        none: 'Aucun',
        name: 'Nom',
        description: 'Description',
        code: 'Code',
        date: 'Date',
        phone: 'Téléphone',
        email: 'Email',
        address: 'Adresse',
        type: 'Type',
        success: 'Succès',
        error: 'Erreur',
        no_results: 'Aucun résultat trouvé',
        select_placeholder: 'Sélectionner une option',
    },

    // Navigation et structure globale
    nav: {
        platform: 'PLATEFORME',
        dashboard: 'Tableau de bord',
        administration: 'Administration',
        finance: 'COMPTABILITÉ & FINANCES',
        receipts: 'Recettes',
        expenses: 'Dépenses',
        budgets: 'Budgets',
        categories: 'Catégories',
        accounts: 'Comptes',
        financial_reports: 'États Financiers',
        store: 'PROCURE / BOUTIQUE',
        inventory: 'Inventaire',
        pos: 'Caisse (Ventes)',
        sales_report: 'Rapport des Ventes',
        settings: 'Paramètres',
        profile: 'Mon Profil',
        logout: 'Se déconnecter',
    },

    // Module d'Administration et ses cartes principales
    admin: {
        title: 'Administration',
        subtitle: 'Panneau de contrôle centralisé pour la gestion du système.',
        no_modules: 'Aucun module accessible',
        no_modules_desc:
            "Votre profil utilisateur ne dispose actuellement d'aucune habilitation d'administration.",

        // Modules individuels
        institution_title: 'Institution & Campus',
        institution_desc:
            'Matières, niveaux, cycles, classes et établissements.',
        login_appearance_title: 'Apparence & Identité',
        login_appearance_desc:
            'Photos du carrousel, logo (connexion & menu latéral), favicon et contacts.',

        periodes_title: 'Années & Périodes Scolaires',
        periodes_desc:
            "Années, trimestres, séquences et paramètres d'évaluation.",

        matieres_title: 'Matières & Coefficients',
        matieres_desc:
            'Catalogue des disciplines, blocs pédagogiques et grille des coefficients.',

        eleves_title: 'Élèves & Inscriptions',
        eleves_desc:
            'Base élève globale, inscriptions, réinscriptions et transferts.',

        users_title: 'Gestion des Utilisateurs',
        users_desc: "Gérer les comptes, personnels et statuts d'accès.",

        personnels_title: 'Personnel & Ressources Humaines',
        personnels_desc:
            'Gestion des employés, contrats, enseignants et départements pédagogiques.',

        attributions_title: 'Attribution des Classes & Matières',
        attributions_desc:
            'Répartition pédagogique des cours, charge horaire et professeurs principaux.',

        notes_title: 'Saisie des Notes & Évaluations',
        notes_desc:
            'Saisie des notes par séquence, statuts de présence, compétences APC et verrouillage.',

        releves_notes_title: 'Relevés de Notes & Fiches de Notation',
        releves_notes_desc:
            'Génération et impression des fiches de report de notes vierges ou complétées par classe et matière.',

        bulletins_title: 'Bulletins Scolaires & Résultats',
        bulletins_desc:
            'Calcul des moyennes trimestrielles, rangs, mentions et génération des PDF officiels.',

        progression_title: 'Cahier de Texte & Progression Pédagogique',
        progression_desc:
            'Consignation des séances de cours, contrôle horaire ministériel et visa hiérarchique du censeur.',

        finances_title: 'Finances & Tarifs',
        finances_desc:
            'Types de frais, grille tarifaire, remises, bourses et paramétrage financier.',

        guichet_scolarites_title: 'Guichet & Scolarités',
        guichet_scolarites_desc:
            "Guichet d'encaissement par classe, comptes courants élèves, reçus infalsifiables et verrou de solvabilité.",

        discipline_title: 'Absences, Retards & Discipline',
        discipline_desc:
            "Pointage d'assiduité, justifications, sanctions disciplinaires et contrôle de déchéance des mentions honorifiques.",

        archivage_title: "Centre d'Archivage & Rentrée Scolaire",
        archivage_desc:
            'Dossiers des élèves et personnels sortants, masques de numérotation et assistant de reconduction 1-clic.',

        emplois_du_temps_title: 'Emplois du Temps & Salles',
        emplois_du_temps_desc:
            'Planning hebdomadaire, détection anti-conflits, gestion des locaux et décompte des heures de vacation RH.',

        communication_title: 'Communication & Notifications SMS',
        communication_desc:
            "Diffusion de campagnes SMS groupées, alertes automatiques d'absences/notes et passerelle GSM 7-bit.",

        deliberations_title: 'Délibérations & Conseil de Classe',
        deliberations_desc:
            'Procès-verbal officiel, calcul et déchéance des mentions, validation humaine des promotions.',

        statistiques_title: 'Statistiques & Bordereaux',
        statistiques_desc:
            'Rapports de rentrée, parité de genre, formulaires réglementaires MINESEC / MINEDUB.',

        roles_title: 'Rôles & Permissions',
        roles_desc: "Définir les profils et niveaux d'accès au système.",

        system_update_title: 'Mise à jour & Versions',
        system_update_desc:
            'Gestionnaire de versions SemVer (tags GitHub), sauvegarde SQL et mise à jour en 1 clic.',
    },

    // Module 9 : Attribution des Classes & Matières (Gesco 9)
    attributions: {
        title: 'Attribution des Classes & Matières',
        subtitle:
            'Répartition des cours par classe, gestion de la charge horaire des enseignants et professeurs principaux.',
        tab_classes: 'Vue par Classe (Répartition)',
        tab_enseignants: 'Vue par Enseignant (Charge horaire)',
        new_attribution: 'Affecter un cours',
        batch_matrix: 'Matrice de la classe',
        set_pp: 'Professeur Principal',
        edit_attribution: "Modifier l'attribution",

        // Statistiques KPI
        stat_couverture: 'Taux de Couverture',
        stat_attributions: 'Cours Attribués',
        stat_mobilises: 'Enseignants Mobilisés',
        stat_surcharge: "En Surcharge / Heures sup'",
        stat_souscharge: 'En Sous-charge',
        stat_heures_total: 'Total Heures Réelles',

        // Champs & Formulaires
        annee_scolaire: 'Année Scolaire',
        classe: "Classe d'enseignement",
        matiere: 'Discipline / Matière',
        enseignant: 'Enseignant responsable',
        volume_horaire: 'Volume horaire réel (h/semaine)',
        is_titulaire: 'Enseignant titulaire du cours',
        professeur_principal: 'Professeur Principal',
        aucun_pp: 'Aucun professeur principal désigné',

        // Charge horaire
        charge_contractuelle: 'Quota contractuel',
        charge_reelle: 'Heures attribuées',
        ecart: 'Écart horaire',
        statut_sous_charge: 'Sous-charge',
        statut_equilibre: 'Équilibré',
        statut_surcharge: 'Surcharge (Vacation)',

        // Matrice de classe
        matiere_requise: 'Matière au programme',
        coefficient: 'Coefficient',
        pourvu: 'Attribué',
        non_pourvu: 'Non attribué',
        taux_pourvoi: 'Taux de pourvoi',
        delete_confirm_title: 'Révoquer cette attribution ?',
        delete_confirm_desc:
            "L'enseignant ne sera plus affecté à ce cours. Les notes déjà saisies seront conservées.",
    },

    // Module 8 : Personnel & Ressources Humaines (RH)
    personnel: {
        title: 'Personnel & Ressources Humaines',
        subtitle:
            'Gestion intégrée des employés, contrats, enseignants et départements pédagogiques.',
        tab_personnels: 'Registre du Personnel',
        tab_departements: 'Départements Pédagogiques',
        new_personnel: 'Nouveau personnel',
        new_departement: 'Nouveau département',
        edit_personnel: 'Modifier la fiche personnel',
        edit_departement: 'Modifier le département',
        personnel_detail: 'Détails du membre du personnel',

        // Statistiques
        stat_total: 'Effectif Total',
        stat_actifs: 'Personnel Actif',
        stat_enseignants: 'Enseignants Qualifiés',
        stat_departements: 'Départements',
        stat_avec_compte: "Comptes d'Accès Liés",

        // Formulaire Personnel - Sections
        section_civil: 'État Civil & Contact',
        section_contract: 'Affectation & Contrat de Travail',
        section_pedagogical: 'Qualification Pédagogique (Enseignant)',
        section_user_account: "Compte d'Accès Utilisateur (Optionnel)",

        // Champs
        matricule: 'Matricule',
        nom: 'Nom de famille',
        prenom: 'Prénom(s)',
        nom_complet: 'Nom complet',
        sexe: 'Genre',
        date_naissance: 'Date de naissance',
        lieu_naissance: 'Lieu de naissance',
        telephone: 'Téléphone principal',
        telephone_secondaire: 'Téléphone secondaire',
        email: 'Adresse email professionnelle',
        adresse: 'Adresse géographique',
        etablissement: "Établissement d'affectation",
        departement: 'Département pédagogique',
        sans_departement: 'Aucun département',
        fonction_principale: 'Fonction principale',
        type_contrat: 'Type de contrat',
        date_embauche: "Date d'embauche",
        statut: 'Statut administratif',
        numero_cnps: 'Numéro CNPS / Sécurité Sociale',
        diplome: 'Diplôme le plus élevé',
        observations: 'Observations & Remarques',
        is_enseignant: 'Ce personnel est un enseignant',
        specialite: 'Spécialité / Discipline',
        volume_horaire: 'Volume horaire hebdomadaire (h)',
        taux_vacation: 'Taux horaire de vacation (FCFA)',

        // Gestion du compte utilisateur
        create_user_checkbox:
            "Créer simultanément un compte d'accès utilisateur",
        link_existing_user: 'Lier à un compte utilisateur existant',
        no_linked_user: 'Aucun compte utilisateur lié',
        user_login: 'Identifiant de connexion (Login)',
        user_email: 'Email de connexion',
        user_password: 'Mot de passe temporaire',
        user_role: "Rôle d'accès au système",
        has_account: 'Compte actif',
        no_account: 'Pas de compte',

        // Départements
        dep_nom: 'Nom du département',
        dep_code: 'Code / Sigle',
        dep_chef: 'Chef de département',
        dep_effectif: 'Effectif enseignant',
        dep_no_chef: 'Aucun chef désigné',
        dep_description: 'Description du département',

        // Actions & Confirmations
        toggle_status: 'Changer le statut',
        delete_confirm_title: "Confirmer l'archivage",
        delete_confirm_desc:
            'Voulez-vous vraiment archiver la fiche de ce personnel ? Les données historiques seront conservées.',
        delete_dep_title: 'Supprimer ce département ?',
        delete_dep_desc:
            'Les enseignants rattachés seront dissociés mais conservés dans le système.',
    },

    // Authentification et gestion de session
    auth: {
        welcome_title: 'Bienvenue sur SYGES',
        welcome_subtitle: 'Système Intégré de Gestion Scolaire',
        login_title: 'Connexion à votre espace',
        login_subtitle:
            'Entrez vos identifiants pour accéder à la plateforme SYGES',
        login_input_label: 'Identifiant ou Email',
        login_input_placeholder: 'ex: superadmin ou email@domaine.com',
        password_label: 'Mot de passe',
        password_placeholder: '••••••••',
        remember_me: 'Se souvenir de moi',
        forgot_password: 'Mot de passe oublié ?',
        sign_in_button: 'Se connecter',
        signing_in_button: 'Connexion en cours...',
        school_edition: 'Édition Établissement',
        feature_grades: 'Suivi Pédagogique & Notes',
        feature_grades_desc:
            'Calcul automatique des moyennes, bulletins scolaires et statistiques.',
        feature_students: 'Gestion des Élèves & Classes',
        feature_students_desc:
            'Dossiers administratifs, inscriptions et contrôle des présences.',
        feature_security: 'Sécurité & Contrôle des Accès',
        feature_security_desc:
            'Gestion fine des profils, habilitations et historique des opérations.',
        error_credentials_title: 'Identifiants incorrects',
        error_credentials_desc:
            'Identifiant ou mot de passe incorrect. Veuillez vérifier vos informations de connexion.',
        cameroon_subsystem: 'Système Éducatif Camerounais',
        mineduc_compliance: 'Conforme aux normes MINESEC & MINEDUB',
        secure_portal: 'Portail Sécurisé',
        encryption_notice:
            'Session chiffrée SSL/TLS 256-bit • Données scolaires protégées',
        need_help: "Besoin d'assistance ?",
        contact_admin: "Contactez l'administration de l'établissement",
        server_operational: 'Plateforme opérationnelle',
    },

    // Sélecteur de langue et internationalisation
    language: {
        switch_language: 'Changer de langue',
        select_language: 'Langue',
        french: 'Français',
        english: 'English',
        current_language: 'Langue actuelle : Français',
    },

    // Module 10 : Saisie des Notes & Évaluations
    notes: {
        title: 'Saisie des Notes & Évaluations',
        subtitle:
            'Saisie rapide des notes séquentielles, gestion des présences, appréciations et compétences APC.',
        select_annee: 'Année Scolaire',
        select_periode: 'Période / Évaluation',
        select_classe: 'Classe',
        select_matiere: 'Matière / Cours',
        grille_title: "Grille d'évaluation",
        no_course_selected:
            'Sélectionnez une classe, une matière et une évaluation pour afficher la grille.',
        col_matricule: 'Matricule',
        col_eleve: 'Nom & Prénom(s)',
        col_note: 'Note / 20',
        col_statut: 'Présence',
        col_cote: 'Cote APC',
        col_appreciation: "Appréciation de l'enseignant",
        col_competence: 'Compétence évaluée (APC)',
        statut_present: 'Présent',
        statut_aj: 'Absent Justifié',
        statut_anj: 'Absent Non Justifié',
        statut_ne: 'Non Évalué',
        btn_save: 'Enregistrer les notes',
        btn_lock: 'Verrouiller la session',
        btn_unlock: 'Déverrouiller la session',
        locked_badge: 'Session Verrouillée',
        open_badge: 'Saisie Ouverte',
        class_average_preview: 'Moyenne provisoire classe',
        graded_count: 'Élèves notés',
        save_success: 'Notes enregistrées avec succès.',
        lock_success: 'Session de notes verrouillée avec succès.',
        unlock_success: 'Session déverrouillée avec succès.',
    },

    // Module 10 : Calcul & Génération des Bulletins
    bulletins: {
        title: 'Bulletins Scolaires & Résultats',
        subtitle:
            'Moteur officiel de calcul des moyennes trimestrielles, rangs, mentions et export PDF scellé.',
        select_classe: 'Sélectionner la classe',
        select_periode: 'Sélectionner le trimestre',
        mode_bulletin: 'Format de Bulletin',
        mode_apc: 'Avec Compétences (APC - Nouvelles Normes)',
        mode_standard: 'Sans Compétences (Standard)',
        tab_eleves: 'Tableau des Résultats',
        col_rang: 'Rang',
        col_eleve: 'Élève',
        col_total: 'Total Points',
        col_moyenne: 'Moyenne / 20',
        col_cote: 'Cote Globale',
        col_mention: 'Mention',
        col_actions: 'Actions',
        btn_preview: 'Aperçu',
        btn_download_pdf: 'PDF Individuel',
        btn_download_class: 'Télécharger toute la classe (PDF)',
        modal_preview_title: 'Prévisualisation du Bulletin Scolaire',
        stat_effectif: 'Effectif évalué',
        stat_moyenne: 'Moyenne générale classe',
        stat_taux: 'Taux de réussite',
        stat_extremes: 'Notes extrêmes [Min - Max]',
        btn_discipline: 'Discipline & Conduite',
        edit_discipline_title: 'Assiduité & Conduite',
        absences_j: 'Absences justifiées (h)',
        absences_nj: 'Absences non justifiées (h)',
        retards: 'Nombre de retards',
        consignes: 'Consignes (heures)',
        avertissements: 'Avertissements de conduite',
        blames: 'Blâmes de conduite',
        exclusions: 'Exclusions (jours)',
        decision_conseil: 'Décision du conseil de classe',
    },
};

export type Translations = typeof fr;
