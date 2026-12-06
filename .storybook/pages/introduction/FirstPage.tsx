import {
  AppBar,
  AppShell,
  Button,
  Metric,
  NavBar,
  Page,
  Row,
  Section,
  Stack,
  Surface,
  TextProvider,
} from "@facet-tools/ui";

export function Overview() {
  return (
    <TextProvider locale="en">
      <AppShell
        theme={{ theme: "facet", mode: "dark" }}
        top={<AppBar brand="Acme" title="Workspace" actions={<Button>Share</Button>} />}
        nav={
          <NavBar
            label="Areas"
            items={[
              { key: "overview", label: "Overview", current: true },
              { key: "records", label: "Records", badge: 3 },
            ]}
          />
        }
      >
        <Page>
          <Stack gap={5}>
            <h1 className="t-text-title">Overview</h1>
            <Row gap={6}>
              <Metric label="Records" value={42} />
              <Metric label="Covered" value={30} of={42} tone="ok" />
            </Row>
            <Section title="Open" meta={3} actions={<Button variant="primary">Add</Button>}>
              <Surface>Three records need a decision.</Surface>
            </Section>
          </Stack>
        </Page>
      </AppShell>
    </TextProvider>
  );
}
