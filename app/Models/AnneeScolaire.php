<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Modèle représentant une Année Scolaire (cadre temporel global).
 *
 * Cadre temporel global dans lequel s'inscrivent toutes les opérations
 * d'inscription, de scolarité, d'évaluation et de bilan (Module 3.1 Gesco).
 *
 * @property int $id
 * @property string $code
 * @property string $nom
 * @property string|null $nom_en
 * @property Carbon $date_debut
 * @property Carbon $date_fin
 * @property string $statut
 * @property string $mode_calcul_moyenne
 * @property bool $is_current
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, Periode> $periodes
 */
class AnneeScolaire extends Model
{
    use HasFactory;

    /**
     * Nom explicite de la table.
     *
     * @var string
     */
    protected $table = 'annees_scolaires';

    /**
     * Les attributs assignables en masse.
     *
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'nom',
        'nom_en',
        'date_debut',
        'date_fin',
        'statut',
        'mode_calcul_moyenne',
        'is_current',
    ];

    /**
     * Typages des attributs.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'date_debut' => 'date:Y-m-d',
        'date_fin' => 'date:Y-m-d',
        'is_current' => 'boolean',
    ];

    /**
     * Les attributs personnalisés automatiquement inclus dans la sérialisation (JSON / Inertia).
     *
     * @var list<string>
     */
    protected $appends = [
        'session',
    ];

    /**
     * Accesseur pour le millésime / session épurée de l'année scolaire (ex: '2026/2027').
     *
     * Permet d'éviter le doublon disgracieux « Année Scolaire : Année Scolaire 2026/2027 »
     * dans les documents officiels imprimables et les listes déroulantes de l'application.
     */
    public function getSessionAttribute(): string
    {
        if (! empty($this->attributes['code'])) {
            return $this->attributes['code'];
        }

        $nom = $this->attributes['nom'] ?? '';

        return trim(preg_replace('/^année\s*scolaire\s*/ui', '', $nom));
    }

    /**
     * Relation un-à-plusieurs vers les périodes (Trimestres / Semestres).
     */
    public function periodes(): HasMany
    {
        return $this->hasMany(Periode::class, 'annee_scolaire_id')->orderBy('ordre');
    }

    /**
     * Relation un-à-plusieurs vers les inscriptions de cette année scolaire.
     */
    public function inscriptions(): HasMany
    {
        return $this->hasMany(Inscription::class, 'annee_scolaire_id');
    }

    /**
     * Récupère l'année scolaire active courante du système.
     */
    public static function current(): ?self
    {
        return self::where('is_current', true)->first() ?? self::latest('id')->first();
    }

    /**
     * Relation un-à-plusieurs vers les attributions pédagogiques de l'année.
     */
    public function attributions(): HasMany
    {
        return $this->hasMany(Attribution::class, 'annee_scolaire_id');
    }
}
