// @vitest-environment happy-dom
import {
  CURRICULUM_CATALOG,
  canAccessTier,
  PROGRAMS,
  type ProgramPatch,
  resolveChildPlan,
} from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AssignChildProgramPlanResponse,
  ChildSummaryDto,
  CreateUserProgramResponse,
  CustomizerCatalogActivityDto,
  CustomizerCatalogUnitDto,
  UpdateUserProgramResponse,
  UserCurriculumProgramsResponse,
  UserProgramSummaryDto,
} from "#shared/types/curriculum-v2";
import ProgramCustomizer from "~/components/curriculum/program-customizer.vue";

const fetchMock = vi.fn();

vi.stubGlobal("$fetch", fetchMock);

const COMMON_STUBS = {
  UIcon: {
    props: ["name"],
    template: '<i :data-icon="name" />',
  },
  NuxtLink: {
    props: ["to"],
    template: '<a :href="to"><slot /></a>',
  },
};

const CHILD_1: ChildSummaryDto = {
  uuid: "child-uuid-1",
  display_name: "Bé Bơ",
  birth_year: 2023,
  avatar_id: "avatar-preset-01",
  status: "active",
};

const CHILD_2: ChildSummaryDto = {
  uuid: "child-uuid-2",
  display_name: "Bé Mít",
  birth_year: 2022,
  avatar_id: "avatar-preset-02",
  status: "active",
};

function createEmptyPatch(): ProgramPatch {
  return {
    hidden_unit_keys: [],
    reordered_unit_keys: [],
    swapped_activities: {},
    added_unit_keys: [],
    adult_notes: {},
  };
}

function buildCatalogUnits(): readonly CustomizerCatalogUnitDto[] {
  return CURRICULUM_CATALOG.units.map((u) => ({
    key: u.key,
    title_vi: u.title_vi,
    summary_vi: u.summary_vi,
    theme_key: u.theme_key,
    age_stage: u.age_stage,
    primary_domain_key: u.primary_domain_key,
    domain_keys: u.domain_keys,
    access_tier: u.access_tier,
    estimated_minutes: u.estimated_minutes,
    activity_keys: u.activity_keys,
    locked: !canAccessTier("standard", u.access_tier),
  }));
}

function buildCatalogActivities(): readonly CustomizerCatalogActivityDto[] {
  return CURRICULUM_CATALOG.activities.map((a) => ({
    key: a.key,
    title_vi: a.title_vi,
    summary_vi: a.summary_vi,
    kind: a.kind,
    phase: a.phase,
    domain_key: a.domain_key,
    age_stage: a.age_stage,
    access_tier: a.access_tier,
    estimated_minutes: a.estimated_minutes,
    locked: !canAccessTier("standard", a.access_tier),
  }));
}

function buildUserProgramSummary(
  overrides: Partial<UserProgramSummaryDto> = {}
): UserProgramSummaryDto {
  const blueprint = PROGRAMS[0];
  if (!blueprint) {
    throw new Error("Missing PROGRAMS[0]");
  }
  const patch = overrides.patch ?? createEmptyPatch();
  const resolved = resolveChildPlan(blueprint, patch, []);

  return {
    uuid: "prog-uuid-1",
    title: "Lộ trình buổi tối của Bơ",
    base_program_key: blueprint.key,
    base_program_name_vi: blueprint.name_vi,
    patch,
    balance: resolved.balance,
    active_children: [CHILD_1],
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

function buildProgramsResponse(
  overrides: Partial<UserCurriculumProgramsResponse> = {}
): UserCurriculumProgramsResponse {
  return {
    user_access_tier: "standard",
    quota: {
      used: 1,
      limit: 5,
      remaining: 4,
      is_unlimited: false,
      can_create: true,
    },
    programs: [buildUserProgramSummary()],
    base_programs: PROGRAMS,
    catalog_units: buildCatalogUnits(),
    catalog_activities: buildCatalogActivities(),
    children: [CHILD_1, CHILD_2],
    ...overrides,
  };
}

describe("ProgramCustomizer component", () => {
  let activeWrapper: VueWrapper | null = null;

  beforeEach(() => {
    fetchMock.mockReset();
  });

  afterEach(() => {
    activeWrapper?.unmount();
    activeWrapper = null;
  });

  it("forks a static program via POST /api/users/curriculum/programs", async () => {
    const initialRes = buildProgramsResponse({
      programs: [],
      quota: {
        used: 0,
        limit: 5,
        remaining: 5,
        is_unlimited: false,
        can_create: true,
      },
    });
    const forkedProgram = buildUserProgramSummary({
      uuid: "prog-uuid-new",
      title: "Lộ trình mới cho Bơ",
      active_children: [],
    });
    const afterForkRes = buildProgramsResponse({
      programs: [forkedProgram],
      quota: {
        used: 1,
        limit: 5,
        remaining: 4,
        is_unlimited: false,
        can_create: true,
      },
    });

    fetchMock
      .mockResolvedValueOnce(initialRes)
      .mockResolvedValueOnce({
        program: forkedProgram,
        quota: afterForkRes.quota,
      } satisfies CreateUserProgramResponse)
      .mockResolvedValueOnce(afterForkRes);

    const wrapper = mount(ProgramCustomizer, {
      global: { stubs: COMMON_STUBS },
    });
    activeWrapper = wrapper;
    await flushPromises();

    await wrapper
      .get('[data-testid="fork-base-select"]')
      .setValue("toddler-rhythm-2-3");
    await wrapper
      .get('[data-testid="fork-title-input"]')
      .setValue("Lộ trình mới cho Bơ");
    await wrapper.get('[data-testid="fork-submit-btn"]').trigger("click");
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith("/api/users/curriculum/programs", {
      method: "POST",
      body: {
        base_program_key: "toddler-rhythm-2-3",
        title: "Lộ trình mới cho Bơ",
      },
    });
    expect(
      wrapper.get('[data-testid="select-program-prog-uuid-new"]').text()
    ).toContain("Lộ trình mới cho Bơ");
  });

  it("disables Fork button and shows /pricing upgrade link when quota.can_create is false", async () => {
    const quotaFullRes = buildProgramsResponse({
      quota: {
        used: 1,
        limit: 1,
        remaining: 0,
        is_unlimited: false,
        can_create: false,
      },
    });
    fetchMock.mockResolvedValueOnce(quotaFullRes);

    const wrapper = mount(ProgramCustomizer, {
      global: { stubs: COMMON_STUBS },
    });
    activeWrapper = wrapper;
    await flushPromises();

    expect(wrapper.get('[data-testid="quota-badge"]').text()).toContain("1/1");
    const forkBtn = wrapper.get('[data-testid="fork-submit-btn"]')
      .element as HTMLButtonElement;
    expect(forkBtn.disabled).toBe(true);
    const upgradeLink = wrapper.get('[data-testid="quota-upgrade-link"]');
    expect(upgradeLink.attributes("href")).toBe("/pricing");
  });

  it("supports hide/unhide, reorder up/down, swap activity, add unit, adult note, and PATCH save", async () => {
    const initialProgram = buildUserProgramSummary();
    const initialRes = buildProgramsResponse({
      programs: [initialProgram],
    });

    const addableUnit = initialRes.catalog_units.find(
      (u) =>
        !(PROGRAMS[0]?.unit_keys.includes(u.key) || u.locked) &&
        u.key === "mam-animals-voices"
    );
    if (!addableUnit) {
      throw new Error("Expected mam-animals-voices to be addable");
    }

    const firstUnitKey = PROGRAMS[0]?.unit_keys[0];
    const secondUnitKey = PROGRAMS[0]?.unit_keys[1];
    if (!(firstUnitKey && secondUnitKey)) {
      throw new Error("Expected 2 units in PROGRAMS[0]");
    }
    const firstUnit = CURRICULUM_CATALOG.units.find(
      (u) => u.key === firstUnitKey
    );
    const firstActKey = firstUnit?.activity_keys[0];
    if (!firstActKey) {
      throw new Error("Expected activity in first unit");
    }
    const swapTarget = initialRes.catalog_activities.find(
      (a) => !a.locked && a.key !== firstActKey
    );
    if (!swapTarget) {
      throw new Error("Expected unlocked swap activity");
    }

    const updatedRes = buildProgramsResponse({
      programs: [initialProgram],
    });
    fetchMock
      .mockResolvedValueOnce(initialRes)
      .mockResolvedValueOnce({
        program: initialProgram,
      } satisfies UpdateUserProgramResponse)
      .mockResolvedValueOnce(updatedRes);

    const wrapper = mount(ProgramCustomizer, {
      global: { stubs: COMMON_STUBS },
    });
    activeWrapper = wrapper;
    await flushPromises();

    // 1. Reorder: move second unit up
    await wrapper
      .get(`[data-testid="move-up-${secondUnitKey}"]`)
      .trigger("click");

    // 2. Hide second unit, then unhide it
    await wrapper
      .get(`[data-testid="hide-unit-${secondUnitKey}"]`)
      .trigger("click");
    expect(
      wrapper.find(`[data-testid="unit-card-${secondUnitKey}"]`).exists()
    ).toBe(false);
    await wrapper
      .get(`[data-testid="unhide-unit-${secondUnitKey}"]`)
      .trigger("click");
    expect(
      wrapper.find(`[data-testid="unit-card-${secondUnitKey}"]`).exists()
    ).toBe(true);

    // 3. Swap activity on first unit
    await wrapper
      .get(`[data-testid="swap-activity-${firstUnitKey}-${firstActKey}"]`)
      .setValue(swapTarget.key);

    // 4. Edit adult note on first unit
    await wrapper
      .get(`[data-testid="adult-note-${firstUnitKey}"]`)
      .setValue("Chơi chậm rãi sau bữa tối.");

    // 5. Add unit from catalog
    await wrapper
      .get('[data-testid="add-unit-select"]')
      .setValue(addableUnit.key);
    await wrapper.get('[data-testid="add-unit-btn"]').trigger("click");

    // 6. Save patch
    await wrapper.get('[data-testid="save-patch-btn"]').trigger("click");
    await flushPromises();

    const patchCall = fetchMock.mock.calls.find(
      (call) =>
        call[0] === `/api/users/curriculum/programs/${initialProgram.uuid}` &&
        (call[1] as { method?: string } | undefined)?.method === "PATCH"
    );
    if (!patchCall) {
      throw new Error("Expected PATCH call to be made");
    }
    const sentBody = (
      patchCall[1] as { body: { title: string; patch: ProgramPatch } }
    ).body;
    expect(sentBody.title).toBe(initialProgram.title);
    expect(sentBody.patch.reordered_unit_keys).toEqual([
      secondUnitKey,
      firstUnitKey,
      ...(PROGRAMS[0]?.unit_keys.slice(2) ?? []),
    ]);
    expect(sentBody.patch.hidden_unit_keys).toEqual([]);
    expect(sentBody.patch.swapped_activities[firstUnitKey]).toEqual({
      [firstActKey]: swapTarget.key,
    });
    expect(sentBody.patch.adult_notes[firstUnitKey]).toBe(
      "Chơi chậm rãi sau bữa tối."
    );
    expect(sentBody.patch.added_unit_keys).toContain(addableUnit.key);
  });

  it("renders non-blocking balance warning (EMPTY_PLAN) and still allows saving", async () => {
    const initialProgram = buildUserProgramSummary();
    const initialRes = buildProgramsResponse({
      programs: [initialProgram],
    });
    fetchMock
      .mockResolvedValueOnce(initialRes)
      .mockResolvedValueOnce({
        program: initialProgram,
      } satisfies UpdateUserProgramResponse)
      .mockResolvedValueOnce(initialRes);

    const wrapper = mount(ProgramCustomizer, {
      global: { stubs: COMMON_STUBS },
    });
    activeWrapper = wrapper;
    await flushPromises();

    // Hide all units -> triggers EMPTY_PLAN warning
    for (const unitKey of PROGRAMS[0]?.unit_keys ?? []) {
      await wrapper
        .get(`[data-testid="hide-unit-${unitKey}"]`)
        .trigger("click");
    }

    const warningBox = wrapper.get('[data-testid="balance-warning"]');
    expect(warningBox.attributes("role")).toBe("status");
    expect(warningBox.text()).toContain("chưa có bài học nào được bật");

    const saveBtn = wrapper.get('[data-testid="save-patch-btn"]')
      .element as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);

    await wrapper.get('[data-testid="save-patch-btn"]').trigger("click");
    await flushPromises();

    const patchCall = fetchMock.mock.calls.find(
      (call) =>
        call[0] === `/api/users/curriculum/programs/${initialProgram.uuid}` &&
        (call[1] as { method?: string } | undefined)?.method === "PATCH"
    );
    expect(patchCall).toBeTruthy();
  });

  it("assigns the selected UserProgram to multiple children via PUT program-plan", async () => {
    const initialProgram = buildUserProgramSummary({
      active_children: [CHILD_1],
    });
    const initialRes = buildProgramsResponse({
      programs: [initialProgram],
    });
    const afterAssignRes = buildProgramsResponse({
      programs: [{ ...initialProgram, active_children: [CHILD_1, CHILD_2] }],
    });

    const assignResponse1: AssignChildProgramPlanResponse = {
      child_uuid: CHILD_1.uuid,
      assigned_plan: {
        source_type: "user_program",
        program_key: initialProgram.base_program_key,
        user_program_uuid: initialProgram.uuid,
        program_name_vi: initialProgram.title,
        program_description_vi: PROGRAMS[0]?.description_vi ?? "",
        cadence_summary_vi: PROGRAMS[0]?.cadence_summary_vi ?? "",
        recommended_age_stages: PROGRAMS[0]?.recommended_age_stages ?? [
          "toddler-2-3",
        ],
        assigned_at: "2026-12-08T00:00:00.000Z",
      },
      age_note_vi: null,
      today_units_count: 2,
    };
    const assignResponse2: AssignChildProgramPlanResponse = {
      ...assignResponse1,
      child_uuid: CHILD_2.uuid,
      age_note_vi: "Bé Mít hơi lớn hơn gợi ý của khung này (không chặn).",
    };

    fetchMock
      .mockResolvedValueOnce(initialRes)
      .mockResolvedValueOnce(assignResponse1)
      .mockResolvedValueOnce(assignResponse2)
      .mockResolvedValueOnce(afterAssignRes);

    const wrapper = mount(ProgramCustomizer, {
      global: { stubs: COMMON_STUBS },
    });
    activeWrapper = wrapper;
    await flushPromises();

    const cb1 = wrapper.get(`[data-testid="child-checkbox-${CHILD_1.uuid}"]`)
      .element as HTMLInputElement;
    const cb2 = wrapper.get(`[data-testid="child-checkbox-${CHILD_2.uuid}"]`)
      .element as HTMLInputElement;
    expect(cb1.checked).toBe(true);
    expect(cb2.checked).toBe(false);

    await wrapper
      .get(`[data-testid="child-checkbox-${CHILD_2.uuid}"]`)
      .trigger("change");
    await wrapper.get('[data-testid="apply-children-btn"]').trigger("click");
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/users/children/${CHILD_1.uuid}/program-plan`,
      {
        method: "PUT",
        body: {
          source_type: "user_program",
          user_program_uuid: initialProgram.uuid,
        },
      }
    );
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/users/children/${CHILD_2.uuid}/program-plan`,
      {
        method: "PUT",
        body: {
          source_type: "user_program",
          user_program_uuid: initialProgram.uuid,
        },
      }
    );

    const banner = wrapper.get('[data-testid="assign-success-banner"]');
    expect(banner.text()).toContain("2 bé");
    expect(banner.text()).toContain("Bé Mít hơi lớn hơn gợi ý");
    expect(
      wrapper.get('[data-testid="assign-go-today-link"]').attributes("href")
    ).toBe("/play/today");
  });
});
