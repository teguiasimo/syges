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
 * Modèle représentant une session formelle de Conseil de Discipline (Phase 5).
 *
 * Conforme aux directives officielles MINESEC régissant les conseils d'établissement au Cameroun.
 *
 * @property int $id
 * @property int $etablissement_id
 * @property int $annee_scolaire_id
 * @property string $numero_session
 * @property Carbon $date_conseil
 * @property string $lieu
 * @property string $president_seance
 * @property string $rapporteur
 * @property string|null $membres_presents
 * @property string $statut
 * @property string|null $observations_generales
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Etablissement $etablissement
 * @property-read AnneeScolaire $anneeScolaire
 * @property-read Collection<int, DossierConseilDiscipline> $dossiers
 */
class ConseilDiscipline extends Model
{
    use BelongsToEtablissement, HasFactory;

    /**
     * Nom de la table associée.
     *
     * @var string
     */
    protected $table = 'conseils_discipline';

    /**
     * Attributs assignables en masse.
     *
     * @var list<string>
     */
    protected $fillable = [
        'etablissement_id',
        'annee_scolaire_id',
        'numero_session',
        'date_conseil',
        'lieu',
        'president_seance',
        'rapporteur',
        'membres_presents',
        'statut',
        'observations_generales',
        'created_by',
    ];

    /**
     * Casts des attributs.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'date_conseil' => 'datetime',
    ];

    /**
     * Relation vers l'établissement.
     */
    public function etablissement(): BelongsTo
    {
        return $this->belongsTo(Etablissement::class);
    }

    /**
     * Relation vers l'année scolaire.
     */
    public function anneeScolaire(): BelongsTo
    {
        return $this->belongsTo(AnneeScolaire::class);
    }

    /**
     * Relation vers les dossiers d'élèves traduits lors de cette session.
     */
    public function dossiers(): HasMany
    {
        return $this->hasMany(DossierConseilDiscipline::class, 'conseil_discipline_id');
    }
}
