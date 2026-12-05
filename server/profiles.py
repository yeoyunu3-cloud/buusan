"""사용자 유형별 기준 (개발 가이드북 6장 표).

who: 안내문에 쓰는 말 ("유아차로 지나가기 어려운 구간")
obstacle_penalty: OSM·현장 조사·제보로 확인된 장애물 (stairs 계단 / curb 턱 / narrow 좁은 보도 / blocked 통행 불가)
ai_penalty: AI가 추정한 장애물. 틀렸을 수 있으므로 길을 막지 않고 비용만 늘린다.
값의 뜻:
  None  → 그 구간을 아예 지나가지 않음 (경로에서 제외)
  숫자  → 그 구간의 비용을 길이 × 숫자로 늘림 (클수록 더 피함)
grade_penalty: 경사 구간의 비용 배수 (soft: 5.6% 초과, hard: 8.3% 초과). None이면 지나가지 않음.
downhill_factor: 내리막 부담 비율. 1이면 오르막과 같고, 0이면 내리막 경사 비용을 더하지 않음.
TODO: 값은 임시. 현장 조사·인터뷰 후 조정. 경사 기준은 법령 원문을 확인한 뒤 확정.
"""

GRADE_SOFT = 5.6    # 접근로 기울기 1/18
GRADE_HARD = 8.3    # 접근로 기울기 1/12

PROFILES = {
    "stroller": {
        "label": "유아차",
        "who": "유아차로",
        "speed_mps": 1.0,
        "obstacle_penalty": {"stairs": None, "curb": 3.0, "narrow": 3.0, "blocked": None},
        "ai_penalty": {"stairs": 10.0, "curb": 2.0},
        "grade_penalty": {"soft": 2.0, "hard": 4.0},
        "downhill_factor": 0.8,
    },
    "tourist": {
        "label": "여행용 캐리어",
        "who": "캐리어를 끌고",
        "speed_mps": 1.0,
        "obstacle_penalty": {"stairs": 10.0, "curb": 1.5, "narrow": 1.5, "blocked": None},
        "ai_penalty": {"stairs": 3.0, "curb": 1.2},
        "grade_penalty": {"soft": 1.5, "hard": 3.0},
        "downhill_factor": 0.5,
    },
    "elderly": {
        "label": "고령자",
        "who": "어르신이",
        "speed_mps": 0.9,
        "obstacle_penalty": {"stairs": 20.0, "curb": 1.0, "blocked": None},
        "ai_penalty": {"stairs": 3.0, "curb": 1.0},
        "grade_penalty": {"soft": 2.0, "hard": 5.0},
        "downhill_factor": 1.0,
    },
    "pregnant": {
        "label": "임산부",
        "who": "임산부가",
        "speed_mps": 0.9,
        # 계단을 오를 수는 있지만 부담이 크고, 내리막은 넘어질 위험이 있어 오르막과 같게 본다
        "obstacle_penalty": {"stairs": 8.0, "curb": 1.0, "blocked": None},
        "ai_penalty": {"stairs": 2.0, "curb": 1.0},
        "grade_penalty": {"soft": 2.0, "hard": 4.0},
        "downhill_factor": 1.0,
    },
    "wheelchair": {
        # 화면에는 "장애인"으로 보이지만 기준은 휠체어다. 시각·청각 장애에 필요한 자료(점자블록, 음향 신호기)는 아직 없다.
        "label": "장애인",
        "who": "휠체어로",
        "speed_mps": 0.9,
        "obstacle_penalty": {"stairs": None, "curb": None, "narrow": 8.0, "blocked": None},
        "ai_penalty": {"stairs": 10.0, "curb": 5.0},
        # TODO: 5m DEM을 쓰게 되면 hard를 None(불가)으로. 30m DEM은 오차가 커서 길을 막지 않는다.
        "grade_penalty": {"soft": 5.0, "hard": 10.0},
        "downhill_factor": 1.0,
    },
    "general": {
        "label": "일반",
        "who": "걸어서",
        "speed_mps": 1.2,
        "obstacle_penalty": {"stairs": 1.0, "curb": 1.0, "blocked": None},
        "ai_penalty": {"stairs": 1.0, "curb": 1.0},
        "grade_penalty": {"soft": 1.0, "hard": 1.0},
        "downhill_factor": 1.0,
    },
}

DEFAULT_PROFILE = "stroller"
# 화면에서 고를 수 있는 유형 (이 순서로 보인다). 고령자·임산부·장애인의 값은 현장 검증 전의 임시 기준이다.
ACTIVE_PROFILES = ("stroller", "tourist", "elderly", "pregnant", "wheelchair")


def care(profile_key):
    """확인된 장애물 가운데 이 유형이 조심해야 하는 종류: 'block'(지나가지 않음) 또는 'avoid'(되도록 피함).
    지도의 장애물 표시와 설명이 이 값을 쓴다."""
    penalties = PROFILES[profile_key]["obstacle_penalty"]
    return {c: "block" if p is None else "avoid" for c, p in penalties.items() if p is None or p >= 2.0}
