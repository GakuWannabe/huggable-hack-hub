import { Card, CardContent } from '@/components/ui/card';
import type { ScannedItem } from '@/hooks/useScannedItems';
import { Package, Scale, Hash, Layers } from 'lucide-react';

interface SummaryStatsProps {
  items: ScannedItem[];
}

export function SummaryStats({ items }: SummaryStatsProps) {
  const totalItems = items.length;
  const totalPieces = items.reduce((sum, item) => sum + item.pieces, 0);
  const totalGross = items.reduce((sum, item) => sum + Number(item.gross_weight), 0);
  const totalNet = items.reduce((sum, item) => sum + Number(item.net_weight), 0);

  const stats = [
    {
      label: 'Total Items',
      value: totalItems,
      icon: Package,
      suffix: '',
    },
    {
      label: 'Total Pieces',
      value: totalPieces,
      icon: Layers,
      suffix: '',
    },
    {
      label: 'Gross Weight',
      value: totalGross.toFixed(2),
      icon: Scale,
      suffix: 'g',
    },
    {
      label: 'Net Weight',
      value: totalNet.toFixed(2),
      icon: Hash,
      suffix: 'g',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold text-foreground">
                  {stat.value}
                  <span className="text-sm font-normal text-muted-foreground ml-1">{stat.suffix}</span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
