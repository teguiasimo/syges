{{--
    Partial Blade partagé — Face VERSO de la carte d'identité scolaire SYGES (86 mm × 53,5 mm).
    Variables attendues :
    - $c (array) : Données normalisées retournées par CarteScolaireController::preparerDonneesCarte().
    - $isUnit (bool, optionnel) : true pour un badge CR-80 unitaire (sans bordure externe).
--}}
@php($unitMode = $isUnit ?? false)
<div class="card-box {{ $unitMode ? 'is-unit' : '' }}">
    {{-- Liseré supérieur assorti à la frise --}}
    <div class="verso-top-accent" style="background-color: {{ $c['couleur_frise'] }};"></div>

    {{-- Identité et coordonnées de l'établissement --}}
    <div class="verso-header">
        <div
            class="verso-school-name"
            style="color: {{ $c['couleur_bandeau'] }}; font-size: {{ $c['etablissement_nom_size_pt'] }}pt;"
        >
            {{ $c['etablissement_nom'] }}
        </div>
        <div class="verso-contact">
            {{ $c['adresse'] }} &bull; {{ $c['labels']['tel'] }} : {{ $c['telephone_direction'] }}
        </div>
    </div>

    {{-- Filigrane logo discret centré --}}
    @if(! empty($c['filigrane_base64']))
        <div class="verso-watermark">
            <img src="{{ $c['filigrane_base64'] }}" alt="">
        </div>
    @endif

    {{-- Corps central : consigne + urgence parent à gauche, QR code de contrôle à droite --}}
    <div class="verso-body">
        <table class="verso-table">
            <tr>
                <td class="verso-left-col">
                    <div class="verso-pill-id">
                        {{ $c['labels']['id_short'] }} : {{ $c['matricule'] }} &bull; {{ $c['annee_nom'] }}
                    </div>
                    <div class="verso-notice">
                        {{ $c['labels']['notice'] }}
                    </div>
                    <div class="verso-emergency">
                        {{ $c['labels']['emergency'] }} : {{ $c['contact_urgence'] }}
                    </div>
                </td>
                <td class="verso-right-col">
                    <div class="verso-qr-box">
                        <img src="{{ $c['qr_code'] }}" class="verso-qr-img" alt="QR">
                    </div>
                    <div class="verso-qr-label">{{ $c['labels']['qr_caption'] }}</div>
                </td>
            </tr>
        </table>
    </div>

    {{-- Bandeau bas avec la devise de l'établissement --}}
    <div
        class="verso-footer"
        style="background-color: {{ $c['couleur_bandeau'] }}; border-top: 1.0mm solid {{ $c['couleur_frise'] }};"
    >
        {{ $c['devise'] }}
    </div>
</div>
