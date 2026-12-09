<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Migration ajoutant le paramètre pédagogique « absence_non_justifiee_zero » sur la table des établissements.
 *
 * Permet à chaque établissement de décider si une absence non justifiée à une évaluation
 * (`statut_presence = 'absent_non_justifie'`) doit compter comme 0/20 dans les moyennes
 * (trimestrielle, séquentielle, annuelle et relevés — activé par défaut) ou être neutralisée.
 */
return new class extends Migration
{
    /**
     * Exécute la migration : ajoute la colonne booléenne `absence_non_justifiee_zero` (activée par défaut).
     */
    public function up(): void
    {
        if (! Schema::hasColumn('etablissements', 'absence_non_justifiee_zero')) {
            Schema::table('etablissements', function (Blueprint $table) {
                $table->boolean('absence_non_justifiee_zero')
                    ->default(true)
                    ->after('seuil_classement_valeur')
                    ->comment('Si vrai (défaut), une absence non justifiée à une évaluation compte comme 0/20 dans les moyennes');
            });
        }
    }

    /**
     * Annule la migration : supprime la colonne `absence_non_justifiee_zero`.
     */
    public function down(): void
    {
        if (Schema::hasColumn('etablissements', 'absence_non_justifiee_zero')) {
            Schema::table('etablissements', function (Blueprint $table) {
                $table->dropColumn('absence_non_justifiee_zero');
            });
        }
    }
};
