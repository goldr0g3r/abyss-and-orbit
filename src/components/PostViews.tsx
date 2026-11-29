import React, { useEffect } from 'react';
import { Eye } from 'lucide-react';
import { useStats } from '../lib/stats';

/** Counts this read and shows the live total. Renders nothing until the API answers. */
export const PostViews: React.FC<{ id: string }> = ({ id }) => {
  const { stats, recordView } = useStats();
  useEffect(() => recordView(id), [id, recordView]);
  if (!stats) return null;
  const n = stats.postViews[id] ?? 0;
  return (
    <span className="inline-flex items-center gap-1">
      · <Eye className="w-3 h-3" /> {n} {n === 1 ? 'read' : 'reads'}
    </span>
  );
};
