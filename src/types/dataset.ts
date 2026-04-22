export interface DatasetIssue {
  id: string;
  type: 'missing' | 'outlier' | 'duplicate' | 'type_mismatch';
  column: string;
  rowIndices: number[];
  severity: 'low' | 'medium' | 'high';
  description: string;
}

export interface DataRow {
  [key: string]: any;
}

export interface Dataset {
  name: string;
  data: DataRow[];
  columns: string[];
  issues: DatasetIssue[];
}
