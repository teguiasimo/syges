import type { Translations } from './fr';

/**
 * English (EN) translation dictionary for the SYGES application.
 * Matches the complete key structure of the French dictionary.
 */
export const en: Translations = {
    // Common elements and action buttons
    common: {
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        edit: 'Edit',
        create: 'Create',
        add: 'Add',
        back: 'Back',
        close: 'Close',
        search: 'Search...',
        filter: 'Filter',
        reset: 'Reset',
        actions: 'Actions',
        status: 'Status',
        active: 'Active',
        inactive: 'Inactive',
        loading: 'Loading...',
        confirm: 'Confirm',
        confirmation_title: 'Are you sure?',
        confirmation_desc: 'This action cannot be undone.',
        yes: 'Yes',
        no: 'No',
        details: 'Details',
        export: 'Export',
        import: 'Import',
        refresh: 'Refresh',
        all: 'All',
        none: 'None',
        name: 'Name',
        description: 'Description',
        code: 'Code',
        date: 'Date',
        phone: 'Phone',
        email: 'Email',
        address: 'Address',
        type: 'Type',
        success: 'Success',
        error: 'Error',
        no_results: 'No results found',
        select_placeholder: 'Select an option',
    },

    // Navigation and global layout
    nav: {
        platform: 'PLATFORM',
        dashboard: 'Dashboard',
        administration: 'Administration',
        finance: 'ACCOUNTING & FINANCE',
        receipts: 'Receipts',
        expenses: 'Expenses',
        budgets: 'Budgets',
        categories: 'Categories',
        accounts: 'Accounts',
        financial_reports: 'Financial Statements',
        store: 'PROCURING / STORE',
        inventory: 'Inventory',
        pos: 'Point of Sale (POS)',
        sales_report: 'Sales Report',
        settings: 'Settings',
        profile: 'My Profile',
        logout: 'Log out',
    },

    // Administration module and main hub cards
    admin: {
        title: 'Administration',
        subtitle: 'Centralized control panel for system management.',
        no_modules: 'No accessible modules',
        no_modules_desc:
            'Your user profile currently has no administrative permissions.',

        // Individual modules
        institution_title: 'Institution & Campus',
        institution_desc:
            'Subjects, levels, cycles, classes and establishments.',
        login_appearance_title: 'Appearance & Branding',
        login_appearance_desc:
            'Login carousel photos, branding logo (login & sidebar), favicon and support contacts.',

        periodes_title: 'Academic Years & Terms',
        periodes_desc: 'Years, terms, sequences and assessment parameters.',

        matieres_title: 'Subjects & Coefficients',
        matieres_desc: 'Course catalog, academic blocks and coefficient grid.',

        eleves_title: 'Students & Enrollments',
        eleves_desc:
            'Global student database, enrollments, re-enrollments and transfers.',

        users_title: 'User Management',
        users_desc: 'Manage accounts, staff and access status.',

        personnels_title: 'Staff & Human Resources',
        personnels_desc:
            'Manage employees, contracts, teachers and academic departments.',

        attributions_title: 'Class & Subject Allocation',
        attributions_desc:
            'Academic course allocation, teaching workload and head teachers.',

        notes_title: 'Grade Entry & Evaluations',
        notes_desc:
            'Sequential grade entry, attendance, CBA competencies and session locking.',

        releves_notes_title: 'Grade Sheets & Mark Registers',
        releves_notes_desc:
            'Generation and printing of blank or pre-filled grade sheets by class and subject.',

        bulletins_title: 'Report Cards & Academic Results',
        bulletins_desc:
            'Term average calculations, class rankings, honors and official PDF generation.',

        progression_title: 'Curriculum Progress & Logbook',
        progression_desc:
            'Lesson tracking, hourly quota monitoring, homework assignment and censor official stamp.',

        finances_title: 'Finance & Fee Structure',
        finances_desc:
            'Fee types, tuition schedule, discounts, scholarships and financial setup.',

        guichet_scolarites_title: 'Cashier & Tuition Desk',
        guichet_scolarites_desc:
            'Class tuition collection, student ledger accounts, tamper-proof receipts and solvency lock.',

        discipline_title: 'Absences, Lateness & Discipline',
        discipline_desc:
            'Attendance tracking, justifications, disciplinary sanctions and honor roll forfeiture checks.',

        archivage_title: 'Administrative Archives & School Re-entry',
        archivage_desc:
            'Outgoing student & staff folders, numbering masks and 1-click annual replication assistant.',

        emplois_du_temps_title: 'Timetables & Classrooms',
        emplois_du_temps_desc:
            'Weekly timetable, conflict detection, classroom assignment and HR substitute workload tracking.',

        communication_title: 'Communication & SMS Notifications',
        communication_desc:
            'Bulk SMS campaigns, automatic attendance/grade alerts and GSM 7-bit gateway management.',

        deliberations_title: 'Deliberations & Class Council',
        deliberations_desc:
            'Official minutes, honor roll calculation/forfeiture and human promotion validation.',

        statistiques_title: 'Statistics & Official Reports',
        statistiques_desc:
            'Enrollment statistics, gender parity and MINESEC / MINEDUB regulatory exam sheets.',

        roles_title: 'Roles & Permissions',
        roles_desc: 'Define system access levels and permissions.',

        system_update_title: 'System Update & Versions',
        system_update_desc:
            'SemVer release manager (GitHub tags), SQL database backup and 1-click remote update.',
    },

    // Module 9 : Attribution des Classes & Matières (Gesco 9)
    attributions: {
        title: 'Class & Subject Allocation',
        subtitle:
            'Course allocation per class, teacher workload monitoring, and head teacher assignment.',
        tab_classes: 'By Class View (Course Allocation)',
        tab_enseignants: 'By Teacher View (Workload)',
        new_attribution: 'Assign a course',
        batch_matrix: 'Class Subject Matrix',
        set_pp: 'Head Teacher',
        edit_attribution: 'Edit allocation',

        // KPI Statistics
        stat_couverture: 'Course Coverage Rate',
        stat_attributions: 'Allocated Courses',
        stat_mobilises: 'Mobilized Teachers',
        stat_surcharge: 'Overloaded / Extra Hours',
        stat_souscharge: 'Underloaded',
        stat_heures_total: 'Total Actual Teaching Hours',

        // Fields & Forms
        annee_scolaire: 'Academic Year',
        classe: 'Class / Grade Section',
        matiere: 'Subject / Discipline',
        enseignant: 'Assigned Teacher',
        volume_horaire: 'Actual weekly hours (hrs/week)',
        is_titulaire: 'Primary / Main course instructor',
        professeur_principal: 'Head Teacher',
        aucun_pp: 'No head teacher assigned',

        // Teaching Workload
        charge_contractuelle: 'Contractual quota',
        charge_reelle: 'Allocated hours',
        ecart: 'Hour discrepancy',
        statut_sous_charge: 'Underloaded',
        statut_equilibre: 'Balanced',
        statut_surcharge: 'Overloaded (Vacation)',

        // Class Matrix
        matiere_requise: 'Curriculum Subject',
        coefficient: 'Coefficient',
        pourvu: 'Allocated',
        non_pourvu: 'Unallocated',
        taux_pourvoi: 'Coverage rate',
        delete_confirm_title: 'Revoke this course allocation?',
        delete_confirm_desc:
            'The teacher will no longer be assigned to this course. Any existing entered grades will be preserved.',
    },

    // Module 8 : Personnel & Ressources Humaines (RH)
    personnel: {
        title: 'Staff & Human Resources',
        subtitle:
            'Integrated management of staff, contracts, teachers, and academic departments.',
        tab_personnels: 'Staff Directory',
        tab_departements: 'Academic Departments',
        new_personnel: 'New staff member',
        new_departement: 'New department',
        edit_personnel: 'Edit staff profile',
        edit_departement: 'Edit department',
        personnel_detail: 'Staff Member Details',

        // Statistics
        stat_total: 'Total Headcount',
        stat_actifs: 'Active Staff',
        stat_enseignants: 'Qualified Teachers',
        stat_departements: 'Departments',
        stat_avec_compte: 'Linked User Accounts',

        // Form Sections
        section_civil: 'Civil Status & Contact',
        section_contract: 'Assignment & Employment Contract',
        section_pedagogical: 'Pedagogical Qualification (Teacher)',
        section_user_account: 'User Access Account (Optional)',

        // Fields
        matricule: 'Staff ID / Matricule',
        nom: 'Last name',
        prenom: 'First name(s)',
        nom_complet: 'Full name',
        sexe: 'Gender',
        date_naissance: 'Date of birth',
        lieu_naissance: 'Place of birth',
        telephone: 'Primary phone',
        telephone_secondaire: 'Secondary phone',
        email: 'Professional email',
        adresse: 'Residential address',
        etablissement: 'Assigned Campus / Establishment',
        departement: 'Academic department',
        sans_departement: 'No department',
        fonction_principale: 'Primary position / function',
        type_contrat: 'Contract type',
        date_embauche: 'Hire date',
        statut: 'Administrative status',
        numero_cnps: 'Social Security / CNPS No.',
        diplome: 'Highest degree / Diploma',
        observations: 'Remarks & Observations',
        is_enseignant: 'This staff member is a teacher',
        specialite: 'Teaching specialty / Subject',
        volume_horaire: 'Weekly teaching hours (hrs)',
        taux_vacation: 'Hourly vacation rate (FCFA)',

        // User account management
        create_user_checkbox: 'Simultaneously create a user login account',
        link_existing_user: 'Link to an existing user account',
        no_linked_user: 'No linked user account',
        user_login: 'Login username',
        user_email: 'Login email',
        user_password: 'Temporary password',
        user_role: 'System access role',
        has_account: 'Active account',
        no_account: 'No account',

        // Departments
        dep_nom: 'Department name',
        dep_code: 'Code / Acronym',
        dep_chef: 'Head of department',
        dep_effectif: 'Teacher count',
        dep_no_chef: 'No head assigned',
        dep_description: 'Department description',

        // Actions & Confirmations
        toggle_status: 'Change status',
        delete_confirm_title: 'Confirm archival',
        delete_confirm_desc:
            'Are you sure you want to archive this staff record? Historical data will be preserved.',
        delete_dep_title: 'Delete this department?',
        delete_dep_desc:
            'Assigned teachers will be unlinked but kept in the system.',
    },

    // Authentication and session management
    auth: {
        welcome_title: 'Welcome to SYGES',
        welcome_subtitle: 'Integrated School Management System',
        login_title: 'Sign in to your account',
        login_subtitle: 'Enter your credentials to access the SYGES platform',
        login_input_label: 'Username or Email',
        login_input_placeholder: 'e.g. superadmin or email@domain.com',
        password_label: 'Password',
        password_placeholder: '••••••••',
        remember_me: 'Remember me',
        forgot_password: 'Forgot password?',
        sign_in_button: 'Sign In',
        signing_in_button: 'Signing in...',
        school_edition: 'School Edition',
        feature_grades: 'Academic Tracking & Grades',
        feature_grades_desc:
            'Automated GPA calculations, report cards and academic statistics.',
        feature_students: 'Student & Class Management',
        feature_students_desc:
            'Administrative records, student registrations and attendance monitoring.',
        feature_security: 'Security & Access Control',
        feature_security_desc:
            'Granular role-based permissions, access control and audit tracking.',
        error_credentials_title: 'Invalid credentials',
        error_credentials_desc:
            'Incorrect username or password. Please verify your login credentials.',
        cameroon_subsystem: 'Cameroonian Education System',
        mineduc_compliance: 'Compliant with MINESEC & MINEDUB standards',
        secure_portal: 'Secure Portal',
        encryption_notice:
            '256-bit SSL/TLS encrypted session • Protected school data',
        need_help: 'Need assistance?',
        contact_admin: 'Contact your school administration',
        server_operational: 'Platform operational',
    },

    // Language switcher and internationalization
    language: {
        switch_language: 'Change language',
        select_language: 'Language',
        french: 'Français',
        english: 'English',
        current_language: 'Current language: English',
    },

    // Module 10 : Grade Entry & Evaluations
    notes: {
        title: 'Grade Entry & Evaluations',
        subtitle:
            'Fast sequential grade entry, attendance tracking, teacher remarks and CBA competencies.',
        select_annee: 'Academic Year',
        select_periode: 'Term / Evaluation',
        select_classe: 'Class',
        select_matiere: 'Subject / Course',
        grille_title: 'Evaluation Grading Grid',
        no_course_selected:
            'Select a class, subject, and evaluation to display the grading sheet.',
        col_matricule: 'Student ID',
        col_eleve: 'Student Name',
        col_note: 'Grade / 20',
        col_statut: 'Attendance',
        col_cote: 'CBA Level',
        col_appreciation: 'Teacher Remarks',
        col_competence: 'Evaluated Competency (CBA)',
        statut_present: 'Present',
        statut_aj: 'Excused Absence',
        statut_anj: 'Unexcused Absence',
        statut_ne: 'Not Evaluated',
        btn_save: 'Save Grades',
        btn_lock: 'Lock Session',
        btn_unlock: 'Unlock Session',
        locked_badge: 'Session Locked',
        open_badge: 'Open for Grading',
        class_average_preview: 'Provisional Class Average',
        graded_count: 'Students Graded',
        save_success: 'Grades successfully saved.',
        lock_success: 'Grading session locked.',
        unlock_success: 'Grading session unlocked.',
    },

    // Module 10 : Report Cards & Results
    bulletins: {
        title: 'Report Cards & Academic Results',
        subtitle:
            'Official computation engine for term averages, class rankings, honors and sealed PDF generation.',
        select_classe: 'Select Class',
        select_periode: 'Select Term',
        mode_bulletin: 'Report Card Format',
        mode_apc: 'With Competencies (CBA - New Official Standards)',
        mode_standard: 'Without Competencies (Standard)',
        tab_eleves: 'Results Table',
        col_rang: 'Rank',
        col_eleve: 'Student',
        col_total: 'Total Points',
        col_moyenne: 'Average / 20',
        col_cote: 'Global CBA Level',
        col_mention: 'Honors',
        col_actions: 'Actions',
        btn_preview: 'Preview',
        btn_download_pdf: 'Individual PDF',
        btn_download_class: 'Download Whole Class (PDF)',
        modal_preview_title: 'Report Card Preview',
        stat_effectif: 'Graded Enrollment',
        stat_moyenne: 'Class Average',
        stat_taux: 'Pass Rate',
        stat_extremes: 'Extreme Grades [Min - Max]',
        btn_discipline: 'Conduct & Attendance',
        edit_discipline_title: 'Student Conduct & Attendance',
        absences_j: 'Excused Absences (hrs)',
        absences_nj: 'Unexcused Absences (hrs)',
        retards: 'Lateness Count',
        consignes: 'Detention (hrs)',
        avertissements: 'Conduct Warnings',
        blames: 'Conduct Reprimands',
        exclusions: 'Suspensions (days)',
        decision_conseil: 'Class Council Decision',
    },
};
