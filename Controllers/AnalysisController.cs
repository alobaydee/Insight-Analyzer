using Microsoft.AspNetCore.Mvc;
using InsightDash.Models;
using InsightDash.Services;

namespace InsightDash.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AnalysisController : ControllerBase
    {
        private readonly IDataAnalysisService _analysisService;

        public AnalysisController(IDataAnalysisService analysisService)
        {
            _analysisService = analysisService;
        }

        [HttpPost("detect")]
        public ActionResult<List<DatasetIssue>> Detect([FromBody] AnalysisRequest request)
        {
            return _analysisService.DetectIssues(request.Data, request.Columns);
        }
    }

    public record AnalysisRequest(List<DataRow> Data, string[] Columns);
}
