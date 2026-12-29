import type { SqlTableData } from '../types/gameArena';

export interface SqlExecutionResult {
  columns: string[];
  rows: Array<Array<string | number>>;
  error?: string;
}

/**
 * Safe deterministic in-memory SQL subset evaluator for SQL Battle Arena.
 * Never uses eval() or executes raw SQL on a database server.
 * Supports: SELECT [cols|aggregates], FROM <table>, [INNER/LEFT] JOIN <table> ON a.x = b.y,
 * WHERE <col op val>, GROUP BY <col>, ORDER BY <col> [ASC|DESC], LIMIT N.
 */
export function runSafeSqlQuery(rawSql: string, tables: SqlTableData[]): SqlExecutionResult {
  const sql = rawSql.trim().replace(/;+\s*$/, '').replace(/\s+/g, ' ');
  if (!sql) return { columns: [], rows: [], error: 'Write a SELECT query first.' };
  if (!/^select\s+/i.test(sql)) {
    return { columns: [], rows: [], error: 'Only read-only SELECT queries are allowed in this sandbox.' };
  }
  if (/\b(drop|delete|insert|update|alter|create|truncate|exec)\b/i.test(sql)) {
    return { columns: [], rows: [], error: 'Write/DDL statements are blocked in the learning sandbox.' };
  }

  const fromMatch = sql.match(/^select\s+(.+?)\s+from\s+([a-z_][a-z0-9_]*)(?:\s+(?:as\s+)?([a-z_][a-z0-9_]*))?(.*)$/i);
  if (!fromMatch) {
    return { columns: [], rows: [], error: 'Could not parse query. Expected: SELECT <columns> FROM <table> ...' };
  }

  const selectClause = fromMatch[1].trim();
  const baseTableName = fromMatch[2].toLowerCase();
  const baseAlias = (fromMatch[3] && !/^(inner|left|join|where|group|order|limit)$/i.test(fromMatch[3]) ? fromMatch[3] : baseTableName).toLowerCase();
  let rest = (fromMatch[3] && /^(inner|left|join|where|group|order|limit)$/i.test(fromMatch[3]) ? `${fromMatch[3]} ` : '') + (fromMatch[4] || '');
  rest = rest.trim();

  const baseTable = tables.find((t) => t.name.toLowerCase() === baseTableName);
  if (!baseTable) {
    return { columns: [], rows: [], error: `Table "${baseTableName}" not found. Available: ${tables.map((t) => t.name).join(', ')}` };
  }

  let records: Array<Record<string, string | number>> = baseTable.rows.map((r) => {
    const obj: Record<string, string | number> = {};
    baseTable.columns.forEach((col, i) => {
      obj[col.toLowerCase()] = r[i];
      obj[`${baseTableName}.${col.toLowerCase()}`] = r[i];
      obj[`${baseAlias}.${col.toLowerCase()}`] = r[i];
    });
    return obj;
  });

  // Optional JOIN
  const joinMatch = rest.match(/^(?:inner\s+|left\s+)?join\s+([a-z_][a-z0-9_]*)(?:\s+(?:as\s+)?([a-z_][a-z0-9_]*))?\s+on\s+([a-z0-9_.]+)\s*=\s*([a-z0-9_.]+)(.*)$/i);
  if (joinMatch) {
    const isLeft = /^left\s+/i.test(rest);
    const jTableName = joinMatch[1].toLowerCase();
    const jAlias = (joinMatch[2] && !/^(where|group|order|limit)$/i.test(joinMatch[2]) ? joinMatch[2] : jTableName).toLowerCase();
    const leftKey = joinMatch[3].toLowerCase();
    const rightKey = joinMatch[4].toLowerCase();
    rest = ((joinMatch[2] && /^(where|group|order|limit)$/i.test(joinMatch[2]) ? `${joinMatch[2]} ` : '') + (joinMatch[5] || '')).trim();

    const jTable = tables.find((t) => t.name.toLowerCase() === jTableName);
    if (!jTable) {
      return { columns: [], rows: [], error: `Joined table "${jTableName}" not found.` };
    }
    const jRecords = jTable.rows.map((r) => {
      const obj: Record<string, string | number> = {};
      jTable.columns.forEach((col, i) => {
        obj[col.toLowerCase()] = r[i];
        obj[`${jTableName}.${col.toLowerCase()}`] = r[i];
        obj[`${jAlias}.${col.toLowerCase()}`] = r[i];
      });
      return obj;
    });

    const next: Array<Record<string, string | number>> = [];
    for (const rec of records) {
      const matches = jRecords.filter((jr) => {
        const lv = rec[leftKey] ?? jr[leftKey];
        const rv = jr[rightKey] ?? rec[rightKey];
        return lv !== undefined && rv !== undefined && String(lv) === String(rv);
      });
      if (matches.length > 0) {
        for (const m of matches) next.push({ ...m, ...rec });
      } else if (isLeft) {
        next.push({ ...rec });
      }
    }
    records = next;
  }

  // Extract LIMIT, ORDER BY, GROUP BY, WHERE
  let limitCount: number | null = null;
  const limitMatch = rest.match(/\blimit\s+(\d+)\s*$/i);
  if (limitMatch) {
    limitCount = Math.max(0, Math.min(100, Number(limitMatch[1])));
    rest = rest.slice(0, limitMatch.index).trim();
  }

  let orderByCol: string | null = null;
  let orderDir: 'asc' | 'desc' = 'asc';
  const orderMatch = rest.match(/\border\s+by\s+([a-z0-9_.()*\s]+?)(?:\s+(asc|desc))?\s*$/i);
  if (orderMatch) {
    orderByCol = orderMatch[1].trim().toLowerCase();
    orderDir = orderMatch[2]?.toLowerCase() === 'desc' ? 'desc' : 'asc';
    rest = rest.slice(0, orderMatch.index).trim();
  }

  let groupByCol: string | null = null;
  const groupMatch = rest.match(/\bgroup\s+by\s+([a-z0-9_.]+)\s*$/i);
  if (groupMatch) {
    groupByCol = groupMatch[1].trim().toLowerCase();
    rest = rest.slice(0, groupMatch.index).trim();
  }

  const whereMatch = rest.match(/^where\s+(.+)$/i);
  if (whereMatch) {
    const conds = whereMatch[1].split(/\s+and\s+/i);
    for (const rawCond of conds) {
      const m = rawCond.trim().match(/^([a-z0-9_.]+)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/i);
      if (!m) continue;
      const col = m[1].toLowerCase();
      const op = m[2];
      const rhsRaw = m[3].trim().replace(/^['"]|['"]$/g, '');
      const rhsNum = Number(rhsRaw);
      records = records.filter((rec) => {
        const val = rec[col];
        if (val === undefined) return false;
        const valNum = Number(val);
        const bothNum = !Number.isNaN(valNum) && !Number.isNaN(rhsNum) && rhsRaw !== '';
        if (op === '=') return String(val).toLowerCase() === rhsRaw.toLowerCase();
        if (op === '!=' || op === '<>') return String(val).toLowerCase() !== rhsRaw.toLowerCase();
        if (op === '>') return bothNum ? valNum > rhsNum : String(val) > rhsRaw;
        if (op === '<') return bothNum ? valNum < rhsNum : String(val) < rhsRaw;
        if (op === '>=') return bothNum ? valNum >= rhsNum : String(val) >= rhsRaw;
        if (op === '<=') return bothNum ? valNum <= rhsNum : String(val) <= rhsRaw;
        return true;
      });
    }
  }

  const selectParts = selectClause.split(',').map((s) => s.trim()).filter(Boolean);
  const hasAggregate = selectParts.some((p) => /\b(count|sum|avg|max|min)\s*\(/i.test(p));

  const computeAgg = (expr: string, group: Array<Record<string, string | number>>): string | number => {
    const agg = expr.match(/^(count|sum|avg|max|min)\s*\(\s*([a-z0-9_.*]+)\s*\)$/i);
    if (!agg) return group[0]?.[expr.toLowerCase()] ?? '';
    const fn = agg[1].toLowerCase();
    const arg = agg[2].toLowerCase();
    if (fn === 'count') return arg === '*' ? group.length : group.filter((r) => r[arg] !== undefined && r[arg] !== '').length;
    const nums = group.map((r) => Number(r[arg])).filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return 0;
    if (fn === 'sum') return Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
    if (fn === 'avg') return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
    if (fn === 'max') return Math.max(...nums);
    if (fn === 'min') return Math.min(...nums);
    return 0;
  };

  let outCols: string[] = [];
  let outObjects: Array<Record<string, string | number>> = [];

  if (selectClause === '*') {
    const firstCols = new Set<string>();
    baseTable.columns.forEach((c) => firstCols.add(c.toLowerCase()));
    if (records[0]) {
      Object.keys(records[0]).forEach((k) => {
        if (!k.includes('.')) firstCols.add(k);
      });
    }
    outCols = Array.from(firstCols);
    outObjects = records;
  } else if (groupByCol || hasAggregate) {
    const groups = new Map<string, Array<Record<string, string | number>>>();
    if (groupByCol) {
      for (const r of records) {
        const key = String(r[groupByCol] ?? '');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(r);
      }
    } else {
      groups.set('__all__', records);
    }

    const parsedSelect = selectParts.map((part) => {
      const aliasMatch = part.match(/^(.+?)\s+as\s+([a-z_][a-z0-9_]*)$/i);
      const expr = aliasMatch ? aliasMatch[1].trim() : part;
      const colName = aliasMatch ? aliasMatch[2].toLowerCase() : expr.toLowerCase();
      return { expr, colName };
    });
    outCols = parsedSelect.map((p) => p.colName);

    for (const grp of groups.values()) {
      const rowObj: Record<string, string | number> = {};
      for (const p of parsedSelect) {
        rowObj[p.colName] = computeAgg(p.expr, grp);
        rowObj[p.expr.toLowerCase()] = rowObj[p.colName];
      }
      outObjects.push(rowObj);
    }
  } else {
    const parsedSelect = selectParts.map((part) => {
      const aliasMatch = part.match(/^(.+?)\s+as\s+([a-z_][a-z0-9_]*)$/i);
      const expr = (aliasMatch ? aliasMatch[1] : part).trim().toLowerCase();
      const colName = (aliasMatch ? aliasMatch[2] : expr.includes('.') ? expr.split('.')[1] : expr).toLowerCase();
      return { expr, colName };
    });
    outCols = parsedSelect.map((p) => p.colName);
    outObjects = records.map((rec) => {
      const rowObj: Record<string, string | number> = {};
      for (const p of parsedSelect) {
        rowObj[p.colName] = rec[p.expr] ?? '';
        rowObj[p.expr] = rowObj[p.colName];
      }
      return rowObj;
    });
  }

  if (orderByCol) {
    outObjects.sort((a, b) => {
      const av = a[orderByCol!] ?? a[orderByCol!.split('.')[1] || ''] ?? '';
      const bv = b[orderByCol!] ?? b[orderByCol!.split('.')[1] || ''] ?? '';
      const an = Number(av);
      const bn = Number(bv);
      const cmp = !Number.isNaN(an) && !Number.isNaN(bn) ? an - bn : String(av).localeCompare(String(bv));
      return orderDir === 'desc' ? -cmp : cmp;
    });
  }

  if (limitCount !== null) outObjects = outObjects.slice(0, limitCount);

  return {
    columns: outCols,
    rows: outObjects.map((o) => outCols.map((c) => o[c] ?? '')),
  };
}
