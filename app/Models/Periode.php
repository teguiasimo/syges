<?php

namespace App\Models;

use App\Concerns\BelongsToEtablissement;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Modèle représentant une Période scolaire (Trimestre ou Semestre).
 *
 * Découpage de l'année scolaire en périodes d'évaluation intermédiaires (Module 3.2 Gesco).
 *
 * @property int $id
 * @property int|null $etablissement_id
 * @property int $annee_scolaire_id
 * @property string $code
 * @property string $nom
 * @property string|null $nom_en
 * @property int $ordre
 * @property Carbon|null $date_debut
 * @property Carbon|null $date_fin
 * @property string $statut
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Etablissement|null $etablissement
 * @property-read AnneeScolaire $anneeScolaire
 * @property-read Collection<int, Evaluation> $evaluations
 */
class Periode extends Model
{
    use BelongsToEtablissement, HasFactory;

    /**
     * Nom explicite de la table.
     *
     * @var string
     */
    protected $table = 'periodes';

    /**
     * Les attributs assignables en masse.
     *
     * @var list<string>
     */
    protected $fillable = [
        'etablissement_id',
        'annee_scolaire_id',
        'code',
        'nom',
        'nom_en',
        'ordre',
        'date_debut',
        'date_fin',
        'statut',
    ];

    /**
     * Typages des attributs.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'etablissement_id' => 'integer',
        'ordre' => 'integer',
        'date_debut' => 'date:Y-m-d',
        'date_fin' => 'date:Y-m-d',
    ];

    /**
     * Configuration des écouteurs d'événements du modèle.
     */
    protected static function booted(): void
    {
        static::creating(function (Periode $periode) {
            if (! $periode->etablissement_id) {
                $periode->etablissement_id = Etablissement::first()?->id;
            }
        });
    }

    /**
     * Relation plusieurs-à-un vers l'Établissement (campus) rattaché.
     */
    public function etablissement(): BelongsTo
    {
        return $this->belongsTo(Etablissement::class, 'etablissement_id');
    }

    /**
     * Relation plusieurs-à-un vers l'Année Scolaire parente.
     */
    public function anneeScolaire(): BelongsTo
    {
        return $this->belongsTo(AnneeScolaire::class, 'annee_scolaire_id');
    }

    /**
     * Relation un-à-plusieurs vers les Évaluations (Séquences).
     */
    public function evaluations(): HasMany
    {
        return $this->hasMany(Evaluation::class, 'periode_id')->orderBy('ordre');
    }

    /**
     * Vérifie si la somme des pondérations des évaluations est égale à 100%.
     */
    public function isPonderationComplete(): bool
    {
        $sum = $this->evaluations()->sum('ponderation');

        return abs($sum - 100.00) < 0.01;
    }
}
