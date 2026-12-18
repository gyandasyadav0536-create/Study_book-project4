import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  School,
  Layers,
  Award,
  Target,
  Landmark,
  TrainFront,
  Building2,
  Globe,
  ChevronRight,
} from 'lucide-react';

const ICON_MAP = {
  BookOpen,
  GraduationCap,
  School,
  Layers,
  Award,
  Target,
  Landmark,
  TrainFront,
  Building2,
  Globe,
};

export default function CategoryCard({ category }) {
  const Icon = ICON_MAP[category.icon] || BookOpen;
  const color = category.accentColor || '#2563EB';

  return (
    <Link
      to={`/categories/${category.slug}`}
      className="group bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-3.5"
    >
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
        style={{ backgroundColor: `${color}15`, color }}
      >
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold text-slate-900 text-sm truncate group-hover:text-blue-600 transition-colors">
          {category.name}
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          {category.bookCount ?? 0} {category.bookCount === 1 ? 'Book' : 'Books'}
        </p>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
    </Link>
  );
}
