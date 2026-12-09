<?php

namespace App\Models;

use App\Concerns\BelongsToEtablissement;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Modèle représentant une séance d'Heure de Consigne / Retenue du Samedi (Phase 5).
 *
 * @property int $id
 * @property int $etablissement_id
 * @property int $annee_scolaire_id
 * @property int $inscription_id
 * @property int $eleve_id
 * @property Carbon $date_consigne
 * @property string|null $heure_debut
 * @property string|null $heure_fin
 * @property int $nombre_heures
 * @property string $motif
 * @property string|null $travail_assigne
 * @property string|null $surveillant_responsable
 * @property string $statut
 * @property string|null $observations
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Etablissement $etablissement
 * @property-read AnneeScolaire $anneeScolaire
 * @property-read Inscription $inscription
 * @property-read Eleve $eleve
 */
class HeureConsigne extends Model
{
    use BelongsToEtablissement, HasFactory;

    /**
     * Nom de la table associée.
     *
     * @var string
     */
    protected $table = 'heures_consigne';

    /**
     * Attributs assignables en masse.
     *
     * @var list<string>
     */
    protected $fillable = [
        'etablissement_id',
        'annee_scolaire_id',
        'inscription_id',
        'eleve_id',
        'date_consigne',
        'heure_debut',
        'heure_fin',
        'nombre_heures',
        'motif',
        'travail_assigne',
        'surveillant_responsable',
        'statut',
        'observations',
        'created_by',
    ];

    /**
     * Casts des attributs.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'date_consigne' => 'date',
        'nombre_heures' => 'integer',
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
     * Relation vers l'inscription.
     */
    public function inscription(): BelongsTo
    {
        return $this->belongsTo(Inscription::class);
    }

    /**
     * Relation directe vers le profil élève.
     */
    public function eleve(): BelongsTo
    {
        return $this->belongsTo(Eleve::class);
    }
}
