"""Build the standalone NET108 Assignment hand-in from the verified repository."""

from pathlib import Path
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED


ROOT = Path(__file__).resolve().parent.parent
LAB_ROOT = next(ROOT.glob("File Lab*/Lab 1 - 8"))
ASSIGNMENT = LAB_ROOT.parent / "Dự án"
WEB = LAB_ROOT / "Lab 4/Source/Lab4.Web/Lab4.Web.csproj"
PUBLISH = ROOT / ".artifacts/assignment-publish"


def add_tree(archive: ZipFile, directory: Path) -> None:
    for file in sorted(directory.rglob("*")):
        if file.is_file() and not {"bin", "obj", ".vs"}.intersection(file.parts):
            archive.write(file, file.relative_to(ROOT))


def main() -> None:
    ASSIGNMENT.mkdir(exist_ok=True)
    run(["dotnet", "publish", str(WEB), "-c", "Release", "-o", str(PUBLISH)], check=True)
    publish_zip = ASSIGNMENT / "Net108Khai_Publish.zip"
    with ZipFile(publish_zip, "w", ZIP_DEFLATED, compresslevel=6) as archive:
        for file in sorted(PUBLISH.rglob("*")):
            if file.is_file():
                archive.write(file, file.relative_to(PUBLISH))
    handin_zip = ASSIGNMENT / "Net108Khai_Assignment.zip"
    with ZipFile(handin_zip, "w", ZIP_DEFLATED, compresslevel=6) as archive:
        for folder in (LAB_ROOT / "Lab 3/Source", LAB_ROOT / "Lab 4/Source"):
            add_tree(archive, folder)
        for file in (
            LAB_ROOT / "Lab 3/Database/01-create-and-seed.sql",
            ASSIGNMENT / "Assignment.Net108Khai.slnx",
            ROOT / "docs/03-san-pham/ASSIGNMENT-MVC-SPEC.md",
            ROOT / "docs/04-van-hanh/ASSIGNMENT-RUN.md",
            ROOT / "scripts/lab4-smoke.ps1",
            publish_zip,
        ):
            archive.write(file, file.relative_to(ROOT))
    with ZipFile(handin_zip) as archive:
        names = archive.namelist()
        assert len(names) == len(set(names)) and any(name.endswith("Lab4.Web.csproj") for name in names)
        assert any(name.endswith("01-create-and-seed.sql") for name in names)
    print(f"Ready: {handin_zip}")


if __name__ == "__main__":
    main()
