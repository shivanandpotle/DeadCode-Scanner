"""Gemini AI integration for generating code roasts and verdicts."""

import json
from google import genai
from config import Config

MODEL = "gemini-2.0-flash"


def get_gemini_client():
    """Return a Gemini client when an API key is configured."""
    if not Config.GEMINI_API_KEY:
        return None

    return genai.Client(api_key=Config.GEMINI_API_KEY)


def generate_verdict(analysis_results, repo_info):
    """
    Send analysis data to Gemini AI and get a structured verdict.
    Returns: overall_score, letter_grade, ai_summary, ai_verdict, per-category scores.
    """
    client = get_gemini_client()
    if client is None:
        return _fallback_response(analysis_results)

    prompt = _build_prompt(analysis_results, repo_info)

    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
        )
        return _parse_response(response.text, analysis_results)
    except Exception as e:
        print(f"Gemini API error: {e}")
        return _fallback_response(analysis_results)


def _build_prompt(analysis_results, repo_info):
    """Build the prompt for Gemini AI."""
    findings = analysis_results.get("findings", {})
    scores = analysis_results.get("scores", {})
    stats = analysis_results.get("stats", {})

    # Count findings by severity
    severity_counts = {"critical": 0, "warning": 0, "info": 0}
    for category_findings in findings.values():
        for finding in category_findings:
            sev = finding.get("severity", "info")
            severity_counts[sev] = severity_counts.get(sev, 0) + 1

    # Build findings summary
    findings_text = ""
    for category, items in findings.items():
        findings_text += f"\n### {category.upper().replace('_', ' ')} ({len(items)} issues)\n"
        for item in items[:10]:  # Limit to top 10 per category
            findings_text += f"- [{item['severity'].upper()}] {item['message']}"
            if item.get("file"):
                findings_text += f" (in {item['file']})"
            findings_text += "\n"

    return f"""You are a brutally honest senior code reviewer who has seen thousands of codebases. 
You have a sarcastic, savage but constructive personality. Think of a mix between a strict tech lead and a comedy roast.

Analyze this codebase scan report and provide your verdict.

## Repository Info
- Name: {repo_info.get('full_name', 'unknown')}
- Primary Language: {repo_info.get('language', 'unknown')}
- Stars: {repo_info.get('stargazers_count', 0)}
- Total Files Analyzed: {stats.get('total_files', 0)}
- Total Lines of Code: {stats.get('total_lines', 0)}
- Languages Found: {json.dumps(stats.get('languages', {}))}

## Static Analysis Scores (0-100, higher = better)
- Dead Code Score: {scores.get('dead_code', 0)}/100
- Security Score: {scores.get('security', 0)}/100
- Tech Debt Score: {scores.get('tech_debt', 0)}/100
- Architecture Score: {scores.get('architecture', 0)}/100

## Issue Counts
- Critical: {severity_counts['critical']}
- Warnings: {severity_counts['warning']}
- Info: {severity_counts['info']}

## Detailed Findings
{findings_text}

---

Respond in EXACTLY this JSON format (no markdown, no code blocks, just raw JSON):
{{
    "overall_score": <number 0-100>,
    "letter_grade": "<A+/A/B+/B/C+/C/D/F>",
    "ai_summary": "<2-3 sentence professional summary of the codebase quality>",
    "ai_verdict": "<3-5 sentence SAVAGE but constructive roast. Be brutally funny. Reference specific findings. Use analogies. Make the developer laugh AND cry. End with one genuinely helpful tip.>",
    "security_score": <number 0-100>,
    "dead_code_score": <number 0-100>,
    "architecture_score": <number 0-100>,
    "tech_debt_score": <number 0-100>,
    "top_issues": [
        "<one-line description of issue 1>",
        "<one-line description of issue 2>",
        "<one-line description of issue 3>"
    ]
}}

Rules:
- Be savage but fair. Don't give an A to a repo with critical security issues.
- If there are hardcoded secrets, ROAST them for it.
- If there are no tests, be BRUTAL about it.
- If the code is actually good, acknowledge it but find SOMETHING to roast.
- The verdict should feel like a comedy roast — specific, personal, funny.
- Overall score should be a weighted average: Security (30%), Architecture (25%), Tech Debt (25%), Dead Code (20%).
"""


def _parse_response(response_text, analysis_results):
    """Parse the Gemini response into a structured dict."""
    try:
        # Try to extract JSON from the response
        text = response_text.strip()
        # Remove markdown code blocks if present
        if text.startswith("```"):
            text = text.split("\n", 1)[1]
            text = text.rsplit("```", 1)[0]
        
        data = json.loads(text)
        return {
            "overall_score": min(100, max(0, int(data.get("overall_score", 50)))),
            "letter_grade": data.get("letter_grade", "C"),
            "ai_summary": data.get("ai_summary", "Analysis complete."),
            "ai_verdict": data.get("ai_verdict", "No verdict generated."),
            "security_score": min(100, max(0, int(data.get("security_score", 50)))),
            "dead_code_score": min(100, max(0, int(data.get("dead_code_score", 50)))),
            "architecture_score": min(100, max(0, int(data.get("architecture_score", 50)))),
            "tech_debt_score": min(100, max(0, int(data.get("tech_debt_score", 50)))),
            "top_issues": data.get("top_issues", []),
            "findings": analysis_results.get("findings", {}),
        }
    except (json.JSONDecodeError, Exception) as e:
        print(f"Failed to parse Gemini response: {e}")
        print(f"Raw response: {response_text[:500]}")
        return _fallback_response(analysis_results)


def _fallback_response(analysis_results):
    """Generate a fallback response if Gemini fails."""
    scores = analysis_results.get("scores", {})
    overall = int(
        scores.get("security", 50) * 0.3
        + scores.get("architecture", 50) * 0.25
        + scores.get("tech_debt", 50) * 0.25
        + scores.get("dead_code", 50) * 0.2
    )

    grade_map = [(90, "A+"), (85, "A"), (80, "B+"), (75, "B"),
                 (70, "C+"), (65, "C"), (50, "D"), (0, "F")]
    letter = "F"
    for threshold, grade in grade_map:
        if overall >= threshold:
            letter = grade
            break

    return {
        "overall_score": overall,
        "letter_grade": letter,
        "ai_summary": "Static analysis completed. Review the findings below for detailed insights.",
        "ai_verdict": "The AI reviewer took one look at your code and needed a moment. Check the findings — they speak for themselves.",
        "security_score": scores.get("security", 50),
        "dead_code_score": scores.get("dead_code", 50),
        "architecture_score": scores.get("architecture", 50),
        "tech_debt_score": scores.get("tech_debt", 50),
        "top_issues": [],
        "findings": analysis_results.get("findings", {}),
    }
