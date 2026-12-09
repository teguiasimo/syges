{{--
    Planche A4 Portrait — VERSO uniquement (10 cartes par feuille : 2 colonnes × 5 lignes).
    Applique automatiquement le miroir horizontal bord long (colonne droite ↔ colonne gauche)
    y compris pour une dernière carte orpheline impaire, afin de correspondre exactement au Recto.
--}}
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Planche Cartes Scolaires — Verso (A4)</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 0;
        }
    </style>
    @include('cartes.partials._styles')
</head>
<body>
    @foreach($planches as $pageIndex => $planche)
        @php($rows = $planche->values()->chunk(2))
        <div class="a4-sheet">
            <div class="sheet-header-meta">
                SYGES &bull; Planche Cartes Scolaires &mdash; VERSO (Miroir duplex bord long) &bull; Page {{ $pageIndex + 1 }} / {{ $planches->count() }} ({{ $planche->count() }} carte{{ $planche->count() > 1 ? 's' : '' }})
            </div>
            <table class="sheet-grid">
                <colgroup>
                    <col style="width: 86mm;">
                    <col style="width: 10mm;">
                    <col style="width: 86mm;">
                </colgroup>
                @foreach($rows as $rowIndex => $pair)
                    @php($items = $pair->values())
                    {{-- Miroir horizontal : la carte gauche du Recto (0) passe à droite au Verso ; la droite (1) passe à gauche --}}
                    @php($versoLeft = $items->get(1))
                    @php($versoRight = $items->get(0))
                    @if($rowIndex > 0)
                        <tr class="sheet-row-spacer"><td colspan="3"></td></tr>
                    @endif
                    <tr>
                        <td class="grid-cell">
                            @if($versoLeft)
                                <div class="crop-wrap">
                                    <div class="crop-tl-h"></div><div class="crop-tl-v"></div>
                                    <div class="crop-tr-h"></div><div class="crop-tr-v"></div>
                                    <div class="crop-bl-h"></div><div class="crop-bl-v"></div>
                                    <div class="crop-br-h"></div><div class="crop-br-v"></div>
                                    @include('cartes.partials._verso', ['c' => $versoLeft])
                                </div>
                            @endif
                        </td>
                        <td class="grid-gutter"></td>
                        <td class="grid-cell">
                            @if($versoRight)
                                <div class="crop-wrap">
                                    <div class="crop-tl-h"></div><div class="crop-tl-v"></div>
                                    <div class="crop-tr-h"></div><div class="crop-tr-v"></div>
                                    <div class="crop-bl-h"></div><div class="crop-bl-v"></div>
                                    <div class="crop-br-h"></div><div class="crop-br-v"></div>
                                    @include('cartes.partials._verso', ['c' => $versoRight])
                                </div>
                            @endif
                        </td>
                    </tr>
                @endforeach
            </table>
        </div>
    @endforeach
</body>
</html>
