<?php

namespace App\Models;

use App\Concerns\BelongsToEtablissement;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Modèle représentant une Dérogation ou Dispense Officielle pour un élève (Phase 4).
 *
 * Conforme aux directives MINESEC (Cameroun) pour l'inaptitude physique (EPS),
 * les dérogations de langues vivantes et les autorisations médicales.
 *
 * @property int $id
 * @property int $etablissement_id
 * @property int $annee_scolaire_id
 * @property int $inscription_id
 * @property int $eleve_id
 * @property int $matiere_id
 * @property int|null $periode_id
 * @property string $type_dispense
 * @property string $motif
 * @property string|null $reference_certificat
 * @property string|null $medecin_ou_autorite
 * @property Carbon|null $date_debut
 * @property Carbon|null $date_fin
 * @property bool $neutraliser_coefficient
 * @property string $statut
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Etablissement $etablissement
 * @property-read AnneeScolaire $anneeScolaire
 * @property-read Inscription $inscription
 * @property-read Eleve $eleve
 * @property-read Matiere $matiere
 * @property-read Periode|null $periode
 * @property-read User|null $auteur
 */
class DispenseEleve extends Model
{
    use BelongsToEtablissement, HasFactory;

    /**
     * Nom de la table associée.
     *
     * @var string
     */
    protected $table = 'dispenses_eleves';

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
        'matiere_id',
        'periode_id',
        'type_dispense',
        'motif',
        'reference_certificat',
        'medecin_ou_autorite',
        'date_debut',
        'date_fin',
        'neutraliser_coefficient',
        'statut',
        'created_by',
    ];

    /**
     * Casts des attributs.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'date_debut' => 'date',
        'date_fin' => 'date',
        'neutraliser_coefficient' => 'boolean',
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
     * Relation vers l'inscription de l'élève.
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

    /**
     * Relation vers la matière faisant l'objet de la dispense (ex: EPS).
     */
    public function matiere(): BelongsTo
    {
        return $this->belongsTo(Matiere::class);
    }

    /**
     * Relation vers la période trimestrielle concernée (null si annuelle).
     */
    public function periode(): BelongsTo
    {
        return $this->belongsTo(Periode::class);
    }

    /**
     * Relation vers l'utilisateur ayant saisi la dispense.
     */
    public function auteur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Portée pour filtrer les dispenses validées et actives.
     *
     * @param  Builder  $query
     * @return Builder
     */
    public function scopeValidees($query)
    {
        return $query->where('statut', 'validee');
    }
}
