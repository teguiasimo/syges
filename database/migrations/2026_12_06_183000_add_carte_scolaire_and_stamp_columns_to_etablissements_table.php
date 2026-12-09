<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Migration ajoutant la configuration du cachet officiel, de la signature de direction
 * (avec contrôle de portée Cartes Scolaires vs États/Bulletins) et des couleurs
 * personnalisables du modèle uniforme de carte scolaire sur chaque établissement.
 */
return new class extends Migration
{
    /**
     * Exécute l'ajout des colonnes de cachet, signature et personnalisation des cartes.
     */
    public function up(): void
    {
        Schema::table('etablissements', function (Blueprint $table) {
            // Visuels d'authentification propres au campus (PNG transparent recommandé)
            if (! Schema::hasColumn('etablissements', 'cachet_path')) {
                $table->string('cachet_path', 255)->nullable()->after('logo_filigrane');
            }
            if (! Schema::hasColumn('etablissements', 'signature_chef_path')) {
                $table->string('signature_chef_path', 255)->nullable()->after('cachet_path');
            }

            // Interrupteurs de portée : actifs sur les cartes scolaires par défaut, désactivés sur les autres états
            if (! Schema::hasColumn('etablissements', 'afficher_cachet_cartes')) {
                $table->boolean('afficher_cachet_cartes')->default(true)->after('signature_chef_path');
            }
            if (! Schema::hasColumn('etablissements', 'afficher_signature_cartes')) {
                $table->boolean('afficher_signature_cartes')->default(true)->after('afficher_cachet_cartes');
            }
            if (! Schema::hasColumn('etablissements', 'afficher_cachet_etats')) {
                $table->boolean('afficher_cachet_etats')->default(false)->after('afficher_signature_cartes');
            }
            if (! Schema::hasColumn('etablissements', 'afficher_signature_etats')) {
                $table->boolean('afficher_signature_etats')->default(false)->after('afficher_cachet_etats');
            }

            // Opacité du cachet en filigrane (15 % à 90 %, défaut 45 %) et couleurs optionnelles de la carte
            if (! Schema::hasColumn('etablissements', 'carte_cachet_opacite')) {
                $table->unsignedTinyInteger('carte_cachet_opacite')->default(45)->after('afficher_signature_etats');
            }
            if (! Schema::hasColumn('etablissements', 'carte_couleur_bandeau')) {
                $table->string('carte_couleur_bandeau', 7)->default('#008FD5')->after('carte_cachet_opacite');
            }
            if (! Schema::hasColumn('etablissements', 'carte_couleur_frise')) {
                $table->string('carte_couleur_frise', 7)->default('#FACC15')->after('carte_couleur_bandeau');
            }
        });
    }

    /**
     * Annule l'ajout des colonnes si un rollback est demandé.
     */
    public function down(): void
    {
        Schema::table('etablissements', function (Blueprint $table) {
            $columns = [
                'cachet_path',
                'signature_chef_path',
                'afficher_cachet_cartes',
                'afficher_signature_cartes',
                'afficher_cachet_etats',
                'afficher_signature_etats',
                'carte_cachet_opacite',
                'carte_couleur_bandeau',
                'carte_couleur_frise',
            ];

            $existing = array_values(array_filter($columns, fn (string $col) => Schema::hasColumn('etablissements', $col)));
            if (! empty($existing)) {
                $table->dropColumn($existing);
            }
        });
    }
};
