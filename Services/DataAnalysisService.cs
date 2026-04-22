using System;
using System.Collections.Generic;
using System.Linq;
using InsightDash.Models;

namespace InsightDash.Services
{
    public interface IDataAnalysisService
    {
        List<DatasetIssue> DetectIssues(List<DataRow> data, string[] columns);
        List<DataRow> FixIssue(List<DataRow> data, DatasetIssue issue);
    }

    public class DataAnalysisService : IDataAnalysisService
    {
        public List<DatasetIssue> DetectIssues(List<DataRow> data, string[] columns)
        {
            var issues = new List<DatasetIssue>();

            foreach (var col in columns)
            {
                var missingIndices = data
                    .Select((row, index) => new { row, index })
                    .Where(x => !x.row.ContainsKey(col) || x.row[col] == null || string.IsNullOrWhiteSpace(x.row[col].ToString()))
                    .Select(x => x.index)
                    .ToArray();

                if (missingIndices.Length > 0)
                {
                    issues.Add(new DatasetIssue(
                        $"missing-{col}",
                        "missing",
                        col,
                        missingIndices,
                        missingIndices.Length / (double)data.Count > 0.2 ? "high" : "medium",
                        $"{missingIndices.Length} missing values found in \"{col}\"."
                    ));
                }

                // Outlier detection for numeric columns
                var numericValues = data
                    .Where(r => r.ContainsKey(col) && r[col] != null && double.TryParse(r[col].ToString(), out _))
                    .Select(r => double.Parse(r[col].ToString()))
                    .ToList();

                if (numericValues.Count > data.Count * 0.5)
                {
                    double avg = numericValues.Average();
                    double std = Math.Sqrt(numericValues.Average(v => Math.Pow(v - avg, 2)));

                    var outlierIndices = data
                        .Select((row, index) => new { row, index })
                        .Where(x => x.row.ContainsKey(col) && x.row[col] != null && double.TryParse(x.row[col].ToString(), out double val) && Math.Abs(val - avg) > std * 3)
                        .Select(x => x.index)
                        .ToArray();

                    if (outlierIndices.Length > 0)
                    {
                        issues.Add(new DatasetIssue(
                            $"outlier-{col}",
                            "outlier",
                            col,
                            outlierIndices,
                            "low",
                            $"{outlierIndices.Length} statistical outliers detected in \"{col}\"."
                        ));
                    }
                }
            }

            return issues;
        }

        public List<DataRow> FixIssue(List<DataRow> data, DatasetIssue issue)
        {
            // Porting logic for C# backend implementation
            return data; // Placeholder for backend fixing logic
        }
    }
}
