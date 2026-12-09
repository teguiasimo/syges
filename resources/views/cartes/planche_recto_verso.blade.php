{{--
    Planche A4 Portrait — RECTO & VERSO ALTERNÉS (10 cartes par planche : 2 colonnes × 5 lignes).
    Pour chaque lot de 10 cartes :
    - Feuille impaire : RECTO (carte 0 à gauche, carte 1 à droite).
    - Feuille paire : VERSO en miroir horizontal exact bord long (carte 1 à gauche, carte 0 à droite ;
      une carte orpheline en fin de lot reste vide à gauche et s'imprime à droite derrière son Recto).
--}}
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Planche Cartes Scolaires — Recto-Verso Alternés (A4)</title>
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

        {{-- FACE RECTO DU LOT --}}
        <div class="a4-sheet">
            <div class="sheet-header-meta">
                SYGES &bull; Lot {{ $pageIndex + 1 }} / {{ $planches->count() }} &mdash; RECTO ({{ $planche->count() }} carte{{ $planche->count() > 1 ? 's' : '' }})
            </div>
            <table class="sheet-grid">
                <colgroup>
                    <col style="width: 86mm;">
                    <col style="width: 10mm;">
                    <col style="width: 86mm;">
                </colgroup>
                @foreach($rows as $rowIndex => $pair)
                    @php($items = $pair->values())
                    @php($leftCard = $items->get(0))
                    @php($rightCard = $items->get(1))
                    @if($rowIndex > 0)
                        <tr class="sheet-row-spacer"><td colspan="3"></td></tr>
                    @endif
                    <tr>
                        <td class="grid-cell">
                            @if($leftCard)
                                <div class="crop-wrap">
                                    <div class="crop-tl-h"></div><div class="crop-tl-v"></div>
                                    <div class="crop-tr-h"></div><div class="crop-tr-v"></div>
                                    <div class="crop-bl-h"></div><div class="crop-bl-v"></div>
                                    <div class="crop-br-h"></div><div class="crop-br-v"></div>
                                    @include('cartes.partials._recto', ['c' => $leftCard])
                                </div>
                            @endif
                        </td>
                        <td class="grid-gutter"></td>
                        <td class="grid-cell">
                            @if($rightCard)
                                <div class="crop-wrap">
                                    <div class="crop-tl-h"></div><div class="crop-tl-v"></div>
                                    <div class="crop-tr-h"></div><div class="crop-tr-v"></div>
                                    <div class="crop-bl-h"></div><div class="crop-bl-v"></div>
                                    <div class="crop-br-h"></div><div class="crop-br-v"></div>
                                    @include('cartes.partials._recto', ['c' => $rightCard])
                                </div>
                            @endif
                        </td>
                    </tr>
                @endforeach
            </table>
        </div>

        {{-- FACE VERSO EN MIROIR HORIZONTAL DU MÊME LOT --}}
        <div class="a4-sheet">
            <div class="sheet-header-meta">
                SYGES &bull; Lot {{ $pageIndex + 1 }} / {{ $planches->count() }} &mdash; VERSO (Miroir duplex bord long &bull; {{ $planche->count() }} carte{{ $planche->count() > 1 ? 's' : '' }})
            </div>
            <table class="sheet-grid">
                <colgroup>
                    <col style="width: 86mm;">
                    <col style="width: 10mm;">
                    <col style="width: 86mm;">
                </colgroup>
                @foreach($rows as $rowIndex => $pair)
                    @php($items = $pair->values())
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
