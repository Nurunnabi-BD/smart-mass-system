import React from 'react';

const Card = ({ title, value, icon: Icon, description, trend, color = 'indigo' }) => {
  const colorMap = {
    indigo: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
    violet: 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 transition-all duration-200 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider dark:text-slate-400">
            {title}
          </span>
          <h3 className="mt-1 text-2xl font-bold text-slate-850 dark:text-white">
            {value}
          </h3>
        </div>
        {Icon && (
          <div className={`rounded-xl p-3 ${colorMap[color] || colorMap.indigo}`}>
            <Icon className="h-6 w-6" />
          </div>
        )}
      </div>

      {(description || trend) && (
        <div className="mt-3 flex items-center gap-2">
          {trend && (
            <span className={`text-xs font-bold ${trend.type === 'up' ? 'text-emerald-500' : 'text-rose-500'}`}>
              {trend.type === 'up' ? '+' : ''}{trend.value}
            </span>
          )}
          {description && (
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {description}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Card;
