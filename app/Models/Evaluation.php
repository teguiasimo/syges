<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Modèle représentant une Évaluation / Séquence d'un trimestre.
 *
 * Composante d'un trimestre destinée à la collecte des notes et au calcul des résultats (Module 3.3 Gesco).
 *
 * @property int $id
 * @property int $periode_id
 * @property string $code
 * @property string $nom
 * @property string|null $nom_en
 * @property int $ordre
 * @property float $ponderation
 * @property Carbon|null $date_debut
 * @property Carbon|null $date_fin
 * @property Carbon|null $date_limite_saisie
 * @property bool $is_locked
 * @property string $statut
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Periode $periode
 */
class Evaluation extends Model
{
    use HasFactory;

    /**
     * Nom explicite de la table.
     *
     * @var string
     */
    protected $table = 'evaluations';

    /**
     * Les attributs assignables en masse.
     *
     * @var list<string>
     */
    protected $fillable = [
        'periode_id',
        'code',
        'nom',
        'nom_en',
        'ordre',
        'ponderation',
        'date_debut',
        'date_fin',
        'date_limite_saisie',
        'is_locked',
        'statut',
    ];

    /**
     * Typages des attributs.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'ordre' => 'integer',
        'ponderation' => 'float',
        'date_debut' => 'date:Y-m-d',
        'date_fin' => 'date:Y-m-d',
        'date_limite_saisie' => 'date:Y-m-d',
        'is_locked' => 'boolean',
    ];

    /**
     * Relation plusieurs-à-un vers la Période (Trimestre) parente.
     */
    public function periode(): BelongsTo
    {
        return $this->belongsTo(Periode::class, 'periode_id');
    }

    /**
     * Indique si la saisie des notes pour cette évaluation est actuellement verrouillée.
     * Soit par verrou manuel, soit par dépassement de la date limite de saisie.
     */
    public function isLockedForGrading(): bool
    {
        if ($this->is_locked) {
            return true;
        }

        if ($this->date_limite_saisie && now()->endOfDay()->isAfter($this->date_limite_saisie->endOfDay())) {
            return true;
        }

        return false;
    }

    /**
     * Relation vers les notes enregistrées pour cette évaluation.
     *
     * @return HasMany<Note>
     */
    public function notes(): HasMany
    {
        return $this->hasMany(Note::class, 'evaluation_id');
    }
}
