# Portfólio · Davi Antônio Santos

Portfólio pessoal de um dev full stack (Web, IoT e 3D). É um site de uma página contado pelo scroll:
cada rolagem avança uma cena, e o personagem é o próprio Davi, modelado, pintado e animado em 3D.

## O que tem aqui

| Cena | Como foi feita |
| --- | --- |
| "Portfólio online" em caligrafia sobre um fundo vivo | Canvas 2D: curvas de nível por *marching squares* sobre ruído, campo de pontos que foge do cursor ou aurora com grade revelada (`?v=1`, `?v=2`, `?v=3`) |
| O nome "Davi" escrito à mão | Traço SVG próprio, desenhado com GSAP DrawSVG no ritmo do scroll, sobre um cartão com faixas de texto |
| O Funko do Davi dá oi, cruza os braços e mostra os projetos | Sequência de quadros renderizados no Blender e desenhados num `<canvas>` de acordo com o progresso do ScrollTrigger |
| Ele senta no PC e a câmera entra na tela | Mais uma sequência de quadros e uma homografia de 4 pontos (CSS `matrix3d`) que cola a próxima seção na tela do monitor durante o zoom |

## Stack

- **Front-end:** React 18 + Vite
- **Animação:** GSAP (ScrollTrigger, DrawSVG) e Lenis para a rolagem suave
- **3D:** Three.js / React Three Fiber (primeira versão) e Blender para modelar, pintar, cortar em peças, criar o esqueleto e renderizar o Funko

## Evolução

O histórico de commits mostra o caminho do projeto:

1. **Primeira versão:** partículas, Davi em 2D, Lego e Funko em 3D em tempo real (código em `src/cena/`).
2. **Repaginada da abertura:** troca do 3D em tempo real por quadros de vídeo guiados pelo scroll, mais leves e com mais controle visual.
3. **Nova abertura com o Funko animado:** a narrativa completa, agora na página inicial. A abertura anterior continua em `versao-anterior.html`.

## Rodar localmente

Precisa de Node 18 ou mais novo.

```bash
npm install
npm run dev
```

- Site: http://localhost:5180 (`?v=1|2|3` troca o fundo, `?f=1|2|3` troca a letra)
- Abertura anterior: http://localhost:5180/versao-anterior.html

## Estrutura

```
src/secoes/      abertura anterior (Hero) e homografia
src/prototipo/   abertura nova (página inicial)
src/cena/        primeira versão (Three.js)
public/proto/    quadros renderizados do Funko e da mesa
ferramentas/     scripts de captura para conferir o site quadro a quadro
```

---

Feito por **Davi Antônio Santos** · [github.com/Davi17Dev](https://github.com/Davi17Dev)
