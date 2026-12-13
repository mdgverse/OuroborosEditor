# SpiderVerse (1.39.0)

## Referência (vídeo do Google Drive, 36 s, 720×1280)

Tutorial de After Effects: "How I recreated the Spider-Verse intro in
After Effects". **Não há prompt de IA** — as legendas são a receita:

1. "I sliced the logo into 3–5 frame segments dozens of times."
2. "On each layer, I changed the logo's style by adding textures,
   shapes, more texture, doodles and glitch."
3. "Repeat this across 20+ layers."
4. "And that's it!" / "You can replace the logo with your own."

Confirmado visualmente: halftone de pontos Ben-Day, hachuras
diagonais, aberração cromática (franjas RGB), glow colorido, shapes
rabiscados à mão com franja cromática (doodles), letras graffiti com
drip, glitch de fatias horizontais, trocas bruscas de paleta — o mesmo
assunto ciclando de tratamento a cada poucos quadros, sobre preto.

Nenhum parâmetro numérico de UI é legível (AE em português, fotos de
monitor); os únicos números lidos são tempos da timeline e "23 px" de
um traço. Todos os parâmetros do nó são, portanto, **adicionados**
para reproduzir os ingredientes observados — nenhum é apresentado
como lido da referência.

## O nó

Imagem → canvas estilizado (fx7Canvas; preview = export):

- **Style**: Color Levels (posterize), Color Pop (saturação), Ink
  Outline + Ink Color (contorno por gradiente), Style Variant + Seed.
- **Halftone & Texture**: Ben-Day dots (raio pela escuridão, cor da
  célula), Hatch Lines diagonais nas sombras, Grain determinístico.
- **Glitch & Chroma**: split R/B em px e fatias horizontais
  deslocadas (`svFatias`, determinísticas por seed+variant).
- **Doodles**: zigue-zagues com franja rosa/ciano nas células de
  borda forte da imagem (`svRabiscos` sobre a grade de bordas).
- **Output**: Effect Amount mistura sobre a fonte.

Style Variant é o equivalente estático do "próximo segmento" do
vídeo: muda seed de glitch/rabiscos/grão sem tocar nos demais
parâmetros. Todas as seções nascem **recolhidas** (closed).

## Performance

Núcleo puro `svProcessa`: 1 passada, typed arrays, sem alocação por
pixel; passes com Amount 0 são pulados (glitch/doodle/halftone).
Benchmark no teste: 1024×1024 em ~100 ms neste ambiente. O editor só
re-renderiza nós sujos (debounce/coalescência existentes valem).
