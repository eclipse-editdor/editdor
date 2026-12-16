# Contributing to Eclipse EdiTDor

Any contribution to this project is welcome.
If you want to report a bug or question, please check the [issue list](https://github.com/eclipse-editdor/editdor/issues) or create a new issue.

If you want to contribute to this project by coding, please fork the repository and then follow the general contribution guidelines described [here](https://github.com/firstcontributions/first-contributions/blob/master/README.md).

The follow extended contribution guidelines also applies:

- Maximum of one **open** pull request per contributer at a given time.
- Maximum of one **open** issue assign per contributer at a given time.
- If an exception is necessary regarding the previous statements, contact the maintainer.
- The use of AI and related tools is permitted. To increase the accuracy of these tools use the files provided in the `.github/instructions` folder and the `copilot-instructions.md` file. However, the following policy is mandatory:

      1. As a contributor, you are responsible for the code you submit, whether you use AI tools or write it yourself. Some AI tools offer settings, features, or modes that can help, but these are no substitute for your own review of code quality, correctness, style, security, and licensing.

      2. With all AI tools, contributors should be mindful of their limitations. Carefully review any suggested or generated code or comments to ensure nothing is inherently harmful, malicious, or outright incorrect.

      3. By contributing you are indicating you have the permission and rights to submit the content to a project, so take care in checking that the output of the tool is compatible with the project’s license. The “Signed-Off-By” label in your contribution is a statement that you take responsibility for the entire contents of the commit, including any parts that were generated or assisted by AI tools or other tools

      4. This policy does not supersede any project specific requirements around actions to be taken prior to the submission of changes into review

EdiTDor is an [Eclipse IoT](https://iot.eclipse.org) project and as such is governed by the Eclipse Development process.
This process helps us in creating great open source software within a safe legal framework.

Thus, before your contribution can be accepted by the project team, contributors must electronically sign the [Eclipse Contributor Agreement (ECA)](http://www.eclipse.org/legal/ECA.php) and follow these preliminary steps:

- Obtain an [Eclipse Foundation account](https://accounts.eclipse.org/)
  - Anyone who currently uses Eclipse Bugzilla or Gerrit systems already has one of those
  - Newcomers can [create a new account](https://accounts.eclipse.org/user/register?destination=user)
- Add your GiHub username to your Eclipse Foundation account
  - ([Log into Eclipse](https://accounts.eclipse.org/))
  - Go to the _Edit Profile_ tab
  - Fill in the _GitHub ID_ under _Social Media Links_ and save
- Sign the [Eclipse Contributor Agreement](http://www.eclipse.org/legal/ECA.php)
  - ([Log into Eclipse](https://accounts.eclipse.org/))
  - If the _Status_ entry _Eclipse Contributor Agreement_ has a green checkmark, the ECA is already signed
  - If not, go to the _Eclipse Contributor Agreement_ tab or follow the corresponding link under _Status_
  - Fill out the form and sign it electronically
- Sign-off every commit using the same email address used for your Eclipse account
  - Set the Git user email address with `git config user.email "<your Eclipse account email>"`
  - Add the `-s` flag when you make the commit(s), e.g. `git commit -s -m "feat: add support for magic"`
- Open a [Pull Request](https://github.com/eclipse-editdor/editdor/pulls)

For more information, please see the Eclipse Committer Handbook:
https://www.eclipse.org/projects/handbook/#resources-commit

## Publishing the TDViewer package

The read-only viewer is published to npm as `@editdor/viewer` from `packages/td-viewer`. It is built from this repository, so run these commands from the repository root:

1. Confirm you have publish access to the `@editdor` scope. Set a new version in `packages/td-viewer/package.json` before each release; npm won't let you publish the same name and version twice.
2. Install and build with `yarn install --frozen-lockfile` and `yarn build:viewer`.
3. Preview the tarball with `npm pack ./packages/td-viewer --dry-run`. It should contain the built JavaScript, CSS, public type declaration, license, manifest, and the package README.
4. Sign in with `npm login`. Preview publication with `npm publish ./packages/td-viewer --dry-run`.
5. Publish with `npm publish ./packages/td-viewer`. The package manifest sets public access. Complete any authentication prompt in your terminal.

Publish `packages/td-viewer`, not the private editor app at the repository root.
