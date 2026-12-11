const fs = require('fs');
const path = require('path');

const appTs = `import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Sneaker, SneakerService } from './services/sneaker.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  sneakers = signal<Sneaker[]>([]);
  selectedSneaker = signal<Sneaker | null>(null);
  selectedSize = '';
  customerName = '';
  quantity = 1;
  statusMessage = signal('');

  constructor(private sneakerService: SneakerService) {}

  ngOnInit(): void {
    this.loadSneakers();
  }

  loadSneakers(): void {
    this.sneakerService.getSneakers().subscribe({
      next: (data: Sneaker[]) => this.sneakers.set(data),
      error: () => this.statusMessage.set('No se pudo cargar el catálogo. Revisa el servidor en puerto 3000.')
    });
  }

  openOrder(sneaker: Sneaker): void {
    this.selectedSneaker.set(sneaker);
    const list = sneaker.sizesList && sneaker.sizesList.length
      ? sneaker.sizesList
      : String(sneaker.sizes || '').split(',').map((s) => s.trim()).filter(Boolean);
    this.selectedSize = list[0] || '';
    this.quantity = 1;
    this.statusMessage.set('');
  }

  submitOrder(): void {
    const current = this.selectedSneaker();
    if (!current || !this.customerName.trim() || !this.selectedSize) {
      this.statusMessage.set('Completa tu nombre y selecciona una talla.');
      return;
    }

    this.sneakerService
      .createOrder({
        customer_name: this.customerName.trim(),
        sneaker_id: current.id,
        size_selected: this.selectedSize,
        quantity: this.quantity
      })
      .subscribe({
        next: (res: { message: string; orderId: number; total: number }) => {
          this.statusMessage.set(\`Compra #\${res.orderId} registrada — Total: $\${res.total} MXN\`);
          this.customerName = '';
          this.selectedSneaker.set(null);
          this.loadSneakers();
        },
        error: (err: { error?: { message?: string } }) => {
          this.statusMessage.set(err?.error?.message || 'Error al registrar la compra.');
        }
      });
  }
}
`;

const appHtml = `<div class="page">
  <header class="topbar">
    <span class="brand">JORDAN</span>
    <span class="tag">Edición mínima</span>
  </header>

  <p class="notice" *ngIf="statusMessage()">{{ statusMessage() }}</p>

  <section class="order-panel" *ngIf="selectedSneaker() as item">
    <h2>Comprar: {{ item.model_name }}</h2>
    <p class="muted">{{ item.colorway }} — \${{ item.price }} MXN</p>

    <label>
      Nombre
      <input type="text" [(ngModel)]="customerName" placeholder="Tu nombre" />
    </label>

    <label>
      Talla
      <select [(ngModel)]="selectedSize">
        <option *ngFor="let sz of item.sizesList" [value]="sz">{{ sz }}</option>
      </select>
    </label>

    <label>
      Cantidad
      <input type="number" min="1" [max]="item.stock" [(ngModel)]="quantity" />
    </label>

    <div class="actions">
      <button type="button" class="btn primary" (click)="submitOrder()">Confirmar compra</button>
      <button type="button" class="btn" (click)="selectedSneaker.set(null)">Cancelar</button>
    </div>
  </section>

  <main class="grid" *ngIf="sneakers().length > 0; else emptyState">
    <article class="card" *ngFor="let sneaker of sneakers()">
      <div class="img-box">
        <img [src]="sneaker.image_url" [alt]="sneaker.model_name" *ngIf="sneaker.image_url" />
      </div>
      <div class="card-body">
        <div class="row">
          <h3>{{ sneaker.model_name }}</h3>
          <span class="price">\${{ sneaker.price }}</span>
        </div>
        <p class="muted">{{ sneaker.colorway }}</p>
        <p class="meta">Tallas: {{ sneaker.sizes }} · Stock: {{ sneaker.stock }}</p>
        <button type="button" class="btn primary" [disabled]="sneaker.stock <= 0" (click)="openOrder(sneaker)">
          {{ sneaker.stock > 0 ? 'Comprar' : 'Agotado' }}
        </button>
      </div>
    </article>
  </main>

  <ng-template #emptyState>
    <p class="muted empty">Cargando catálogo o sin tenis disponibles...</p>
  </ng-template>
</div>
`;

fs.writeFileSync(path.join('src', 'app', 'app.ts'), appTs, 'utf8');
fs.writeFileSync(path.join('src', 'app', 'app.html'), appHtml, 'utf8');
console.log('APP.TS Y APP.HTML ACTUALIZADOS');