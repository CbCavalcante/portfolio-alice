import { AfterViewInit, Directive, ElementRef, Input, NgZone, OnDestroy, inject } from '@angular/core';

/**
 * Elementos que entram em cena com fade + subida suave.
 * Os seletores atravessam o encapsulamento de estilo dos componentes.
 */
const REVEAL_TARGETS = [
  '.sobre-content > .foto-wrap',
  '.sobre-texto > *',
  '.wordmark',
  '.namorados-text > *',
  '.namorados-carousel',
  '#loja .container > h2',
  '.loja-texto > *',
  '.servicos > *',
  '.servicos-lista li',
  '#trabalhos > h2',
  '.info-column',
  '.carousel-column',
  '.form-wrapper > h3',
  '.form-wrapper form > *'
].join(',');

/**
 * Uso:
 *   <app-namorados appReveal></app-namorados>          → cortina da seção + itens em sequência
 *   <app-sobre appReveal="items"></app-sobre>          → só os itens (ideal para a primeira seção)
 */
@Directive({
  selector: '[appReveal]',
  standalone: true
})
export class RevealDirective implements AfterViewInit, OnDestroy {
  @Input('appReveal') mode: string = '';

  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private zone = inject(NgZone);

  private sectionObserver?: IntersectionObserver;
  private itemObserver?: IntersectionObserver;

  ngAfterViewInit(): void {
    const reduceMotion =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Sem suporte ou com "reduzir movimento": nada é escondido, tudo aparece normal.
    if (typeof IntersectionObserver === 'undefined' || reduceMotion) {
      return;
    }

    // Espera o template filho terminar de renderizar (ngFor, etc.)
    requestAnimationFrame(() => this.setup());
  }

  private setup(): void {
    const el = this.host.nativeElement;
    const useCurtain = this.mode !== 'items';

    // Fora da zona do Angular para não disparar change detection a cada scroll
    this.zone.runOutsideAngular(() => {
      if (useCurtain) {
        el.classList.add('reveal-section');
        this.sectionObserver = new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) {
              el.classList.add('in');
              this.sectionObserver?.disconnect();
            }
          },
          { threshold: 0.08 }
        );
        this.sectionObserver.observe(el);
      }

      this.itemObserver = new IntersectionObserver(
        entries => {
          let order = 0;
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const target = entry.target as HTMLElement;
            // Se a cortina acabou de abrir, os itens esperam um instante
            const base = useCurtain && !el.classList.contains('in') ? 200 : 0;
            target.style.setProperty('--d', `${base + Math.min(order++, 5) * 90}ms`);
            target.classList.add('in');
            this.itemObserver?.unobserve(target);
          }
        },
        { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
      );

      el.querySelectorAll<HTMLElement>(REVEAL_TARGETS).forEach(item => {
        item.classList.add('reveal-item');
        this.itemObserver!.observe(item);
      });
    });
  }

  ngOnDestroy(): void {
    this.sectionObserver?.disconnect();
    this.itemObserver?.disconnect();
  }
}
