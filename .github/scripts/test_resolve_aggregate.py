"""
Unit tests for resolve-aggregate.py

Run from repo root:
  python -m pytest .github/scripts/test_resolve_aggregate.py -v
"""
import sys
import os
import importlib.util

# ---------------------------------------------------------------------------
# Load resolve-aggregate.py as a module (hyphen in filename needs spec load)
# ---------------------------------------------------------------------------
_SCRIPT = os.path.join(os.path.dirname(__file__), 'resolve-aggregate.py')
_spec = importlib.util.spec_from_file_location('resolve_aggregate', _SCRIPT)
_mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_mod)

resolve_sitemap = _mod.resolve_sitemap
resolve_llms = _mod.resolve_llms


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _sitemap(locs: list[str]) -> str:
    """Build a minimal sitemap.xml string containing the given locs."""
    entries = ''
    for loc in locs:
        entries += f'  <url>\n    <loc>{loc}</loc>\n  </url>\n'
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + entries
        + '</urlset>\n'
    )


# ---------------------------------------------------------------------------
# resolve_sitemap tests
# ---------------------------------------------------------------------------

class TestResolveSitemapNoAncestor:
    """Backward-compat: behaviour without ancestor argument is unchanged."""

    def test_new_url_from_theirs_is_added(self):
        ours = _sitemap(['https://thinkbigtw.com/'])
        theirs = _sitemap(['https://thinkbigtw.com/', 'https://thinkbigtw.com/new-page/'])
        result = resolve_sitemap(ours, theirs)
        assert 'https://thinkbigtw.com/new-page/' in result

    def test_existing_url_not_duplicated(self):
        ours = _sitemap(['https://thinkbigtw.com/'])
        theirs = _sitemap(['https://thinkbigtw.com/'])
        result = resolve_sitemap(ours, theirs)
        assert result.count('<loc>https://thinkbigtw.com/</loc>') == 1

    def test_returns_ours_when_nothing_new(self):
        ours = _sitemap(['https://thinkbigtw.com/'])
        theirs = _sitemap(['https://thinkbigtw.com/'])
        assert resolve_sitemap(ours, theirs) == ours


class TestResolveSitemapBriefingBug:
    """
    Regression: /briefing/ was retired and removed from main (ours).
    A publish branch still carries /briefing/ in its sitemap (theirs).
    Without the ancestor fix the resolver would re-insert /briefing/ into ours.

    Fix: locs present in ancestor but absent from ours must not be re-added.
    """

    def test_briefing_not_reinserted_when_removed_by_main(self):
        briefing = 'https://thinkbigtw.com/briefing/'
        ancestor = _sitemap([briefing, 'https://thinkbigtw.com/'])
        ours     = _sitemap(['https://thinkbigtw.com/'])          # main removed /briefing/
        theirs   = _sitemap([briefing, 'https://thinkbigtw.com/'])  # branch still has it

        result = resolve_sitemap(ours, theirs, ancestor)
        assert briefing not in result, (
            '/briefing/ was removed by main and must not be re-added by resolve_sitemap'
        )

    def test_new_branch_url_still_added_despite_ancestor_check(self):
        """A URL that is genuinely new (not in ancestor, not in ours) must still be added."""
        briefing  = 'https://thinkbigtw.com/briefing/'
        new_page  = 'https://thinkbigtw.com/new-feature/'
        ancestor  = _sitemap([briefing, 'https://thinkbigtw.com/'])
        ours      = _sitemap(['https://thinkbigtw.com/'])
        theirs    = _sitemap([briefing, 'https://thinkbigtw.com/', new_page])

        result = resolve_sitemap(ours, theirs, ancestor)
        assert new_page in result, 'Genuinely new URL from branch must be added'
        assert briefing not in result, '/briefing/ still must not appear'

    def test_ancestor_none_behaves_like_no_ancestor(self):
        """Passing ancestor=None must not raise and must add new locs normally."""
        ours   = _sitemap(['https://thinkbigtw.com/'])
        theirs = _sitemap(['https://thinkbigtw.com/', 'https://thinkbigtw.com/extra/'])
        result = resolve_sitemap(ours, theirs, None)
        assert 'https://thinkbigtw.com/extra/' in result

    def test_multiple_removed_locs_all_blocked(self):
        """Several pages removed by main must all stay absent after resolution."""
        removed = [
            'https://thinkbigtw.com/briefing/',
            'https://thinkbigtw.com/old-event/',
        ]
        kept = 'https://thinkbigtw.com/'
        ancestor = _sitemap(removed + [kept])
        ours     = _sitemap([kept])
        theirs   = _sitemap(removed + [kept])

        result = resolve_sitemap(ours, theirs, ancestor)
        for loc in removed:
            assert loc not in result, f'{loc} must not be re-added'
        assert kept in result


# ---------------------------------------------------------------------------
# resolve_llms smoke tests (unchanged logic, verify no regression)
# ---------------------------------------------------------------------------

class TestResolveLlms:
    def test_new_section_added(self):
        ours   = 'URL: https://thinkbigtw.com/\nTitle: Home\n'
        theirs = ours + '\nURL: https://thinkbigtw.com/new/\nTitle: New\n'
        result = resolve_llms(ours, theirs)
        assert 'URL: https://thinkbigtw.com/new/' in result

    def test_duplicate_not_added(self):
        ours   = 'URL: https://thinkbigtw.com/\nTitle: Home\n'
        result = resolve_llms(ours, ours)
        assert result.count('URL: https://thinkbigtw.com/') == 1
