# Portfólio · Davi Antônio Santos

Portfólio pessoal de um dev full stack (Web, IoT e 3D). É um site de uma página contado pelo scroll:
cada rolagem avança uma cena, e o personagem é o próprio Davi, modelado, pintado e animado em 3D.

**No ar:** https://portfolio-nine-teal-99nlh7904q.vercel.app

## Projetos

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://buzzcodex.com.br"><img src="public/projetos/banner-buzz-codex.webp" alt="Banner da Buzz Codex"></a>
      <h3>Buzz Codex</h3>
      Agência digital web: sites modernos, responsivos e estratégicos para marcas e negócios.
      <br><a href="https://buzzcodex.com.br">buzzcodex.com.br</a>
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/Davi17Dev/marketplace-rural-tcc"><img src="public/projetos/banner-marketplace-rural.webp" alt="Banner do MarketPlace Rural"></a>
      <h3>Marketplace Rural <sub>um projeto Buzz Codex</sub></h3>
      TCC SESI/SENAI: conecta produtores rurais a compradores, com gestão da fazenda, back-end PHP/MySQL e IoT com ESP32.
      <br><a href="https://github.com/Davi17Dev/marketplace-rural-tcc">Davi17Dev/marketplace-rural-tcc</a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://davi17dev.github.io/catalogo/"><img src="public/projetos/banner-catalogo.webp" alt="Banner do catálogo online da consultora"></a>
      <h3>Catálogo</h3>
      Catálogo online para clientes montarem o carrinho e enviarem o pedido à consultora pelo WhatsApp.
      <br><a href="https://davi17dev.github.io/catalogo/">davi17dev.github.io/catalogo</a> · <a href="https://github.com/Davi17Dev/catalogo">Davi17Dev/catalogo</a>
    </td>
    <td width="50%" valign="top">
      <a href="https://vigilarpg.netlify.app"><img src="public/projetos/banner-rpg.webp" alt="Banner do RPG O Pântano dos Afogados"></a>
      <h3>RPG · O Pântano dos Afogados</h3>
      Mesa particular de RPG: site dos jogadores, painel do mestre e tela da TV em tempo real, com seleção de personagens com trava, fichas, iniciativa e trilha sonora.
      <br><a href="https://vigilarpg.netlify.app">vigilarpg.netlify.app</a> · <a href="https://github.com/Davi17Dev/vigilarpg">Davi17Dev/vigilarpg</a>
    </td>
  </tr>
</table>

## O que tem aqui

| Cena | Como foi feita |
| --- | --- |
| "Portfólio online" em caligrafia sobre um fundo vivo | Canvas 2D: curvas de nível por *marching squares* sobre ruído, campo de pontos que foge do cursor ou aurora com grade revelada (`?v=1`, `?v=2`, `?v=3`) |
| O nome "Davi" escrito à mão | Traço SVG próprio, desenhado com GSAP DrawSVG no ritmo do scroll, sobre um cartão com faixas de texto |
| O Funko do Davi dá oi, cruza os braços e mostra os projetos | Sequência de quadros renderizados no Blender e desenhados num `<canvas>` de acordo com o progresso do ScrollTrigger |
| Ele senta no PC e a câmera entra na tela | Mais uma sequência de quadros e uma homografia de 4 pontos (CSS `matrix3d`) que cola a próxima seção na tela do monitor durante o zoom |
| Palácio dos projetos (`palacio.html`) | React Three Fiber: um quarto temático por projeto, modelado no Blender, com três jeitos de visitar (rolar, escolher a porta ou andar com o boneco) |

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
