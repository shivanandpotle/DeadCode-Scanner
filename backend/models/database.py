"""Supabase database client and helper functions."""

from supabase import create_client
from config import Config

supabase = None


def get_supabase_client():
    """Return a Supabase client when configuration is available."""
    global supabase

    if supabase is not None:
        return supabase

    if not Config.SUPABASE_URL or not Config.SUPABASE_KEY:
        return None

    supabase = create_client(Config.SUPABASE_URL, Config.SUPABASE_KEY)
    return supabase


def upsert_user(github_id, username, avatar_url, access_token):
    """Create or update a user after GitHub OAuth login."""
    client = get_supabase_client()
    if client is None:
        return None

    data = {
        "github_id": github_id,
        "username": username,
        "avatar_url": avatar_url,
        "access_token": access_token,
    }
    result = (
        client.table("users")
        .upsert(data, on_conflict="github_id")
        .execute()
    )
    return result.data[0] if result.data else None


def get_user_by_github_id(github_id):
    """Fetch a user by their GitHub ID."""
    client = get_supabase_client()
    if client is None:
        return None

    result = (
        client.table("users")
        .select("*")
        .eq("github_id", github_id)
        .execute()
    )
    return result.data[0] if result.data else None


def create_scan(user_id, repo_owner, repo_name, repo_url):
    """Create a new scan record with 'pending' status."""
    client = get_supabase_client()
    if client is None:
        return None

    data = {
        "user_id": user_id,
        "repo_owner": repo_owner,
        "repo_name": repo_name,
        "repo_url": repo_url,
        "status": "pending",
    }
    result = client.table("scans").insert(data).execute()
    return result.data[0] if result.data else None


def update_scan_status(scan_id, status):
    """Update the status of a scan."""
    client = get_supabase_client()
    if client is None:
        return None

    result = (
        client.table("scans")
        .update({"status": status})
        .eq("id", scan_id)
        .execute()
    )
    return result.data[0] if result.data else None


def update_scan_results(scan_id, results):
    """Store the final scan results."""
    client = get_supabase_client()
    if client is None:
        return None

    data = {
        "status": "complete",
        "overall_score": results.get("overall_score", 0),
        "letter_grade": results.get("letter_grade", "F"),
        "security_score": results.get("security_score", 0),
        "dead_code_score": results.get("dead_code_score", 0),
        "architecture_score": results.get("architecture_score", 0),
        "tech_debt_score": results.get("tech_debt_score", 0),
        "ai_summary": results.get("ai_summary", ""),
        "ai_verdict": results.get("ai_verdict", ""),
        "findings": results.get("findings", {}),
    }
    result = (
        client.table("scans")
        .update(data)
        .eq("id", scan_id)
        .execute()
    )
    return result.data[0] if result.data else None


def get_scan_by_id(scan_id):
    """Fetch a scan by its ID."""
    client = get_supabase_client()
    if client is None:
        return None

    result = (
        client.table("scans")
        .select("*")
        .eq("id", scan_id)
        .execute()
    )
    return result.data[0] if result.data else None


def get_report(repo_owner, repo_name):
    """Fetch the latest completed scan for a repo (public report)."""
    client = get_supabase_client()
    if client is None:
        return None

    result = (
        client.table("scans")
        .select("*, users(username, avatar_url)")
        .eq("repo_owner", repo_owner)
        .eq("repo_name", repo_name)
        .eq("status", "complete")
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    return result.data[0] if result.data else None


def get_user_scans(user_id):
    """Fetch all scans for a user."""
    client = get_supabase_client()
    if client is None:
        return []

    result = (
        client.table("scans")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data
