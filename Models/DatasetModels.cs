using System.Collections.Generic;

namespace InsightDash.Models
{
    public record DatasetIssue(
        string Id,
        string Type,
        string Column,
        int[] RowIndices,
        string Severity,
        string Description
    );

    public class DataRow : Dictionary<string, object> { }

    public record Dataset(
        string Name,
        List<DataRow> Data,
        string[] Columns,
        List<DatasetIssue> Issues
    );
}
