import { Component, input } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Transaction } from '../../models/types';

@Component({
  selector: 'app-transaction-table',
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './transaction-table.html',
  styleUrl: './transaction-table.scss',
})
export class TransactionTable {
  readonly data = input.required<{ status: string; transactions: Transaction[] }>();
}
