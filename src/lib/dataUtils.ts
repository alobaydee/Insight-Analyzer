import { DataRow, DatasetIssue } from '../types/dataset';
import _ from 'lodash';

export const detectIssues = (data: DataRow[], columns: string[]): DatasetIssue[] => {
  const issues: DatasetIssue[] = [];

  columns.forEach(col => {
    const missingIndices: number[] = [];
    const values = data.map(r => r[col]);
    
    // 1. Missing Search
    values.forEach((val, idx) => {
      if (val === null || val === undefined || val === '') {
        missingIndices.push(idx);
      }
    });

    if (missingIndices.length > 0) {
      issues.push({
        id: `missing-${col}`,
        type: 'missing',
        column: col,
        rowIndices: missingIndices,
        severity: missingIndices.length / data.length > 0.2 ? 'high' : 'medium',
        description: `${missingIndices.length} missing values found in "${col}".`
      });
    }

    // 2. Type Mismatch / Outliers in Numeric Columns
    const numericValues = values
      .map(v => Number(v))
      .filter(v => !isNaN(v));

    if (numericValues.length > 0 && numericValues.length > values.length * 0.5) {
      // Possible numeric column
      const avg = _.mean(numericValues);
      const std = Math.sqrt(_.mean(numericValues.map(v => Math.pow(v - avg, 2))));
      
      const outlierIndices: number[] = [];
      values.forEach((val, idx) => {
        const num = Number(val);
        if (!isNaN(num) && Math.abs(num - avg) > std * 3) {
          outlierIndices.push(idx);
        }
      });

      if (outlierIndices.length > 0) {
        issues.push({
          id: `outlier-${col}`,
          type: 'outlier',
          column: col,
          rowIndices: outlierIndices,
          severity: 'low',
          description: `${outlierIndices.length} statistical outliers detected in "${col}".`
        });
      }
    }
  });

  // 3. Duplicates
  const seen = new Set();
  const duplicateIndices: number[] = [];
  data.forEach((row, idx) => {
    const str = JSON.stringify(row);
    if (seen.has(str)) {
      duplicateIndices.push(idx);
    }
    seen.add(str);
  });

  if (duplicateIndices.length > 0) {
    issues.push({
      id: 'duplicates',
      type: 'duplicate',
      column: 'all',
      rowIndices: duplicateIndices,
      severity: 'medium',
      description: `${duplicateIndices.length} duplicate rows found.`
    });
  }

  return issues;
};

export const fixIssue = (data: DataRow[], issue: DatasetIssue): DataRow[] => {
  let newData = [...data];

  switch (issue.type) {
    case 'missing':
      // Basic fix: Fill with mode or 'N/A'
      const colValues = data.map(r => r[issue.column]).filter(v => v !== null && v !== undefined && v !== '');
      const counts = _.countBy(colValues);
      const modeEntry = _.maxBy(_.entries(counts), (entry) => entry[1]);
      const mode = modeEntry ? modeEntry[0] : 'N/A';
      
      newData = newData.map((row, idx) => {
        if (issue.rowIndices.includes(idx)) {
          return { ...row, [issue.column]: mode };
        }
        return row;
      });
      break;
    case 'duplicate':
      newData = _.uniqWith(newData, _.isEqual);
      break;
    case 'outlier':
      // Cap at 3 standard deviations
      const numericCols = data.map(r => Number(r[issue.column])).filter(v => !isNaN(v));
      const avgValue = _.mean(numericCols);
      const stdValue = Math.sqrt(_.mean(numericCols.map(v => Math.pow(v - avgValue, 2))));
      const upper = avgValue + stdValue * 3;
      const lower = avgValue - stdValue * 3;

      newData = newData.map((row, idx) => {
        if (issue.rowIndices.includes(idx)) {
          let val = Number(row[issue.column]);
          if (!isNaN(val)) {
            if (val > upper) val = upper;
            if (val < lower) val = lower;
            return { ...row, [issue.column]: val };
          }
        }
        return row;
      });
      break;
  }

  return newData;
};

export const generatePracticeDataset = () => {
  const departments = ['Engineering', 'Marketing', 'Sales', 'HR', 'Product'];
  const data: DataRow[] = [];
  
  for (let i = 0; i < 50; i++) {
    data.push({
      id: i + 1,
      name: `Employee ${i + 1}`,
      age: Math.floor(Math.random() * 40) + 20,
      salary: Math.floor(Math.random() * 100000) + 40000,
      department: departments[Math.floor(Math.random() * departments.length)],
      performance_score: Math.floor(Math.random() * 10) + 1,
      experience: Math.floor(Math.random() * 15)
    });
  }

  // Inject some issues
  data[5].salary = null;
  data[10].age = 150; // Outlier
  data[15] = { ...data[14] }; // Duplicate

  const columns = ['id', 'name', 'age', 'salary', 'department', 'performance_score', 'experience'];
  return { data, columns };
};
